import { Injectable } from '@nestjs/common';
import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';
import { PaymentTransactionRecord } from '@/modules/payment/domain';
import { CreatePaymentRecordInput, PaymentRepositoryOutboundPortService, RecordPaymentEventInput } from '@/modules/payment/application/ports/outbound';

@Injectable()
export class PaymentRepositoryAdapter implements PaymentRepositoryOutboundPortService {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(input: CreatePaymentRecordInput): Promise<PaymentTransactionRecord> {
    const transaction = await this.prisma.paymentTransaction.create({
      data: {
        provider: input.provider,
        status: 'PENDING',
        reference: input.reference,
        productType: input.productType,
        productId: input.productId,
        title: input.title,
        description: input.description,
        amount: input.amount,
        currency: input.currency,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        studentUserId: this.readStudentUserId(input.metadata),
        metadata: input.metadata as Prisma.InputJsonValue,
      },
    });

    return this.toRecord(transaction);
  }

  async markInitiated(id: string, checkoutUrl: string | undefined, providerRaw: unknown): Promise<PaymentTransactionRecord> {
    const transaction = await this.prisma.paymentTransaction.update({
      where: { id },
      data: {
        status: 'INITIATED',
        checkoutUrl,
        providerRaw: providerRaw as Prisma.InputJsonValue,
      },
    });

    return this.toRecord(transaction);
  }

  async findByReference(reference: string): Promise<PaymentTransactionRecord | null> {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { reference },
    });

    return transaction ? this.toRecord(transaction) : null;
  }

  async updateStatusByReference(reference: string, status: PaymentTransactionRecord['status'], providerRaw?: unknown): Promise<PaymentTransactionRecord> {
    const transaction = await this.prisma.paymentTransaction.update({
      where: { reference },
      data: {
        status,
        providerRaw: providerRaw === undefined ? undefined : (providerRaw as Prisma.InputJsonValue),
      },
    });

    return this.toRecord(transaction);
  }

  async recordEvent(input: RecordPaymentEventInput): Promise<void> {
    const transaction = input.reference
      ? await this.prisma.paymentTransaction.findUnique({
          where: { reference: input.reference },
          select: { id: true },
        })
      : null;

    await this.prisma.paymentTransactionEvent.create({
      data: {
        provider: input.provider,
        reference: input.reference,
        eventType: input.eventType,
        status: input.status,
        payload: input.payload === undefined ? undefined : (input.payload as Prisma.InputJsonValue),
        headers: input.headers === undefined ? undefined : (input.headers as Prisma.InputJsonValue),
        transactionId: transaction?.id,
      },
    });
  }

  private toRecord(transaction: any): PaymentTransactionRecord {
    return {
      id: transaction.id,
      provider: transaction.provider,
      status: transaction.status,
      reference: transaction.reference,
      productType: transaction.productType,
      productId: transaction.productId ?? undefined,
      title: transaction.title,
      description: transaction.description ?? undefined,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      customerName: transaction.customerName ?? undefined,
      customerEmail: transaction.customerEmail,
      customerPhone: transaction.customerPhone ?? undefined,
      checkoutUrl: transaction.checkoutUrl ?? undefined,
      providerRaw: transaction.providerRaw ?? undefined,
      metadata: transaction.metadata ?? undefined,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
    };
  }

  private readStudentUserId(metadata?: Record<string, unknown>): string | undefined {
    const studentUserId = metadata?.studentUserId || metadata?.studentId || metadata?.userId;
    return typeof studentUserId === 'string' && studentUserId.trim() ? studentUserId.trim() : undefined;
  }
}
