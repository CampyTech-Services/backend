import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import axios from 'axios';
import { randomUUID } from 'crypto';
import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformService } from '@/modules/student-platform/application/services/student-platform.service';

export type PaymentProductType = 'CONSULTATION' | 'COURSE' | 'ADMISSION_REPORT' | 'MARKETPLACE' | 'FEATURED_OPPORTUNITY' | 'SPONSORSHIP' | 'OTHER';

export interface InitiateSquadPaymentDto {
  productType: PaymentProductType;
  productId?: string;
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  customerName?: string;
  customerEmail: string;
  customerPhone?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentInitiationResponse {
  id: string;
  reference: string;
  status: string;
  checkoutUrl?: string;
  amount: number;
  currency: string;
}

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly studentPlatformService: StudentPlatformService,
  ) {}

  async initiateSquadPayment(dto: InitiateSquadPaymentDto): Promise<PaymentInitiationResponse> {
    const payload = this.normalizePaymentPayload(dto);
    await this.assertProductIsOpen(payload.productType);
    const reference = this.createReference(payload.productType);

    const transaction = await this.prisma.paymentTransaction.create({
      data: {
        provider: 'SQUAD',
        status: 'PENDING',
        reference,
        productType: payload.productType,
        productId: payload.productId,
        title: payload.title,
        description: payload.description,
        amount: payload.amount,
        currency: payload.currency,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        metadata: payload.metadata as Prisma.InputJsonValue,
      },
    });

    const squadSecretKey = process.env.SQUAD_SECRET_KEY?.trim();

    if (!squadSecretKey) {
      throw new ServiceUnavailableException('Squad payments are not configured. Add SQUAD_SECRET_KEY on the backend.');
    }

    const baseUrl = (process.env.SQUAD_BASE_URL || 'https://sandbox-api-d.squadco.com').replace(/\/$/, '');
    const callbackUrl = payload.callbackUrl || process.env.SQUAD_CALLBACK_URL || process.env.FRONTEND_URL || 'https://campytech.com/services';
    const squadResponse = await axios.post(
      `${baseUrl}/transaction/initiate`,
      {
        amount: Math.round(payload.amount * 100),
        email: payload.customerEmail,
        currency: payload.currency,
        initiate_type: 'inline',
        transaction_ref: reference,
        callback_url: callbackUrl,
        customer_name: payload.customerName,
        metadata: payload.metadata,
      },
      {
        headers: {
          Authorization: `Bearer ${squadSecretKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      },
    );

    const checkoutUrl = this.extractCheckoutUrl(squadResponse.data);
    const updatedTransaction = await this.prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: {
        status: 'INITIATED',
        checkoutUrl,
        providerRaw: squadResponse.data as Prisma.InputJsonValue,
      },
    });

    return this.toInitiationResponse(updatedTransaction);
  }

  async verifySquadPayment(reference: string): Promise<PaymentInitiationResponse> {
    const normalizedReference = reference?.trim();

    if (!normalizedReference) {
      throw new BadRequestException('reference is required');
    }

    const squadSecretKey = process.env.SQUAD_SECRET_KEY?.trim();

    if (!squadSecretKey) {
      throw new ServiceUnavailableException('Squad payments are not configured. Add SQUAD_SECRET_KEY on the backend.');
    }

    const baseUrl = (process.env.SQUAD_BASE_URL || 'https://sandbox-api-d.squadco.com').replace(/\/$/, '');
    const squadResponse = await axios.get(`${baseUrl}/transaction/verify/${encodeURIComponent(normalizedReference)}`, {
      headers: {
        Authorization: `Bearer ${squadSecretKey}`,
      },
      timeout: 20000,
    });
    const transactionStatus = String(squadResponse.data?.data?.transaction_status || squadResponse.data?.data?.status || '').toLowerCase();
    const nextStatus = transactionStatus === 'success' || transactionStatus === 'successful' ? 'PAID' : transactionStatus === 'failed' ? 'FAILED' : 'INITIATED';
    const transaction = await this.prisma.paymentTransaction.update({
      where: { reference: normalizedReference },
      data: {
        status: nextStatus,
        providerRaw: squadResponse.data as Prisma.InputJsonValue,
      },
    });

    return this.toInitiationResponse(transaction);
  }

  private normalizePaymentPayload(dto: InitiateSquadPaymentDto): Required<Omit<InitiateSquadPaymentDto, 'productId' | 'description' | 'customerName' | 'customerPhone' | 'callbackUrl' | 'metadata'>> &
    Pick<InitiateSquadPaymentDto, 'productId' | 'description' | 'customerName' | 'customerPhone' | 'callbackUrl' | 'metadata'> {
    const amount = Number(dto.amount);
    const customerEmail = dto.customerEmail?.trim().toLowerCase();
    const title = dto.title?.trim();
    const productType = dto.productType;

    if (!productType) {
      throw new BadRequestException('productType is required');
    }

    if (!title) {
      throw new BadRequestException('title is required');
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      throw new BadRequestException('A valid customerEmail is required');
    }

    if (!Number.isFinite(amount) || amount < 100) {
      throw new BadRequestException('amount must be at least 100 NGN');
    }

    return {
      productType,
      productId: dto.productId?.trim() || undefined,
      title,
      description: dto.description?.trim() || undefined,
      amount,
      currency: (dto.currency?.trim().toUpperCase() || 'NGN').slice(0, 8),
      customerName: dto.customerName?.trim() || undefined,
      customerEmail,
      customerPhone: dto.customerPhone?.trim() || undefined,
      callbackUrl: dto.callbackUrl?.trim() || undefined,
      metadata: dto.metadata || {},
    };
  }

  private async assertProductIsOpen(productType: PaymentProductType): Promise<void> {
    if (this.studentPlatformService.isStudentPlatformPaymentProduct(productType)) {
      await this.studentPlatformService.assertFeatureEnabled();
    }
  }

  private extractCheckoutUrl(data: any): string | undefined {
    return data?.data?.checkout_url || data?.data?.checkoutUrl || data?.checkout_url || data?.checkoutUrl || data?.data?.payment_url || data?.data?.paymentUrl;
  }

  private createReference(productType: PaymentProductType): string {
    return `campy_${productType.toLowerCase()}_${Date.now()}_${randomUUID().slice(0, 8)}`;
  }

  private toInitiationResponse(transaction: any): PaymentInitiationResponse {
    return {
      id: transaction.id,
      reference: transaction.reference,
      status: transaction.status,
      checkoutUrl: transaction.checkoutUrl ?? undefined,
      amount: Number(transaction.amount),
      currency: transaction.currency,
    };
  }
}
