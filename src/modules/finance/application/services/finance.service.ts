import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { PaginationResult } from '@/common/types';

export type FinanceEntryType = 'INCOME' | 'EXPENSE';
export type FinanceEntryStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';
export type FinanceEntryGroup =
  | 'REVENUE'
  | 'SAVINGS'
  | 'LOANS'
  | 'PARTNERSHIP_DEALS'
  | 'STOCKS'
  | 'REAL_ESTATE'
  | 'DIVIDENDS'
  | 'OPERATIONS'
  | 'TAX'
  | 'PAYROLL'
  | 'OTHER';

export interface CreateFinanceEntryDto {
  title: string;
  description?: string;
  type: FinanceEntryType;
  group?: FinanceEntryGroup;
  amount: number;
  category?: string;
  startupName?: string;
  counterparty?: string;
  reference?: string;
  receiptUrl?: string;
  receiptFileName?: string;
  status?: FinanceEntryStatus;
  occurredAt?: Date;
}

export type UpdateFinanceEntryDto = Partial<CreateFinanceEntryDto>;

export interface FinanceEntryResponse {
  id: string;
  title: string;
  description?: string;
  type: FinanceEntryType;
  group: FinanceEntryGroup;
  amount: number;
  category?: string;
  startupName?: string;
  counterparty?: string;
  reference?: string;
  receiptUrl?: string;
  receiptFileName?: string;
  status: FinanceEntryStatus;
  occurredAt: Date;
  createdById: string;
  createdBy?: {
    id: string;
    displayName: string;
    email: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params: {
    page?: number;
    limit?: number;
    type?: FinanceEntryType;
    group?: FinanceEntryGroup;
    status?: FinanceEntryStatus;
  }): Promise<PaginationResult<FinanceEntryResponse>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 25);

    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }

    const where = {
      ...(params.type ? { type: params.type } : {}),
      ...(params.group ? { group: params.group } : {}),
      ...(params.status ? { status: params.status } : {}),
    };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.financeEntry.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        include: {
          createdBy: {
            select: {
              id: true,
              displayName: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.financeEntry.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toResponse(item)),
      total,
      page,
      limit,
    };
  }

  async summary(): Promise<{
    income: number;
    expenses: number;
    pending: number;
    balance: number;
    assets: number;
    savings: number;
    loans: number;
    revenue: number;
    receiptsCount: number;
    confirmedCount: number;
    pendingCount: number;
    groups: Record<FinanceEntryGroup, number>;
  }> {
    const entries = await this.prisma.financeEntry.findMany({
      select: {
        type: true,
        group: true,
        amount: true,
        status: true,
        receiptUrl: true,
      },
    });

    return entries.reduce(
      (summary, entry) => {
        const amount = Number(entry.amount);
        const group = entry.group as FinanceEntryGroup;

        if (entry.status === 'PENDING') {
          summary.pending += amount;
          summary.pendingCount += 1;
          return summary;
        }

        if (entry.status !== 'CONFIRMED') {
          return summary;
        }

        summary.confirmedCount += 1;
        summary.groups[group] = (summary.groups[group] ?? 0) + amount;

        if (['STOCKS', 'REAL_ESTATE', 'DIVIDENDS'].includes(group)) {
          summary.assets += amount;
        }

        if (group === 'SAVINGS') {
          summary.savings += amount;
        }

        if (group === 'LOANS') {
          summary.loans += amount;
        }

        if (group === 'REVENUE') {
          summary.revenue += amount;
        }

        if (entry.receiptUrl) {
          summary.receiptsCount += 1;
        }

        if (entry.type === 'INCOME') {
          summary.income += amount;
        } else {
          summary.expenses += amount;
        }

        summary.balance = summary.income - summary.expenses;
        return summary;
      },
      {
        income: 0,
        expenses: 0,
        pending: 0,
        balance: 0,
        assets: 0,
        savings: 0,
        loans: 0,
        revenue: 0,
        receiptsCount: 0,
        confirmedCount: 0,
        pendingCount: 0,
        groups: {
          REVENUE: 0,
          SAVINGS: 0,
          LOANS: 0,
          PARTNERSHIP_DEALS: 0,
          STOCKS: 0,
          REAL_ESTATE: 0,
          DIVIDENDS: 0,
          OPERATIONS: 0,
          TAX: 0,
          PAYROLL: 0,
          OTHER: 0,
        },
      },
    );
  }

  async create(dto: CreateFinanceEntryDto, createdById: string): Promise<FinanceEntryResponse> {
    const entry = await this.prisma.financeEntry.create({
      data: {
        title: this.requireText(dto.title, 'title'),
        description: dto.description?.trim() || undefined,
        type: dto.type,
        group: dto.group ?? 'REVENUE',
        amount: this.normalizeAmount(dto.amount),
        category: dto.category?.trim() || undefined,
        startupName: dto.startupName?.trim() || undefined,
        counterparty: dto.counterparty?.trim() || undefined,
        reference: dto.reference?.trim() || undefined,
        receiptUrl: this.normalizeOptionalUrl(dto.receiptUrl),
        receiptFileName: dto.receiptFileName?.trim() || undefined,
        status: dto.status ?? 'CONFIRMED',
        occurredAt: dto.occurredAt ?? new Date(),
        createdById,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    return this.toResponse(entry);
  }

  async update(id: string, dto: UpdateFinanceEntryDto): Promise<FinanceEntryResponse> {
    await this.requireEntry(id);

    const entry = await this.prisma.financeEntry.update({
      where: { id },
      data: {
        title: dto.title !== undefined ? this.requireText(dto.title, 'title') : undefined,
        description: dto.description !== undefined ? dto.description?.trim() || null : undefined,
        type: dto.type,
        group: dto.group,
        amount: dto.amount !== undefined ? this.normalizeAmount(dto.amount) : undefined,
        category: dto.category !== undefined ? dto.category?.trim() || null : undefined,
        startupName: dto.startupName !== undefined ? dto.startupName?.trim() || null : undefined,
        counterparty: dto.counterparty !== undefined ? dto.counterparty?.trim() || null : undefined,
        reference: dto.reference !== undefined ? dto.reference?.trim() || null : undefined,
        receiptUrl: dto.receiptUrl !== undefined ? this.normalizeOptionalUrl(dto.receiptUrl) || null : undefined,
        receiptFileName: dto.receiptFileName !== undefined ? dto.receiptFileName?.trim() || null : undefined,
        status: dto.status,
        occurredAt: dto.occurredAt,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    return this.toResponse(entry);
  }

  async delete(id: string): Promise<boolean> {
    await this.requireEntry(id);
    await this.prisma.financeEntry.delete({ where: { id } });
    return true;
  }

  private async requireEntry(id: string): Promise<void> {
    const entry = await this.prisma.financeEntry.findUnique({ where: { id }, select: { id: true } });

    if (!entry) {
      throw new NotFoundException(`Finance entry with id "${id}" not found`);
    }
  }

  private normalizeAmount(amount: number): number {
    const normalizedAmount = Number(amount);

    if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
      throw new BadRequestException('Finance amount must be greater than zero');
    }

    return normalizedAmount;
  }

  private requireText(value: string, field: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`Finance ${field} cannot be empty`);
    }

    return normalized;
  }

  private normalizeOptionalUrl(value?: string): string | undefined {
    const normalized = value?.trim();

    if (!normalized) {
      return undefined;
    }

    try {
      return new URL(normalized).toString();
    } catch {
      throw new BadRequestException('Receipt URL must be a valid URL');
    }
  }

  private toResponse(entry: any): FinanceEntryResponse {
    return {
      ...entry,
      amount: Number(entry.amount),
      description: entry.description ?? undefined,
      category: entry.category ?? undefined,
      startupName: entry.startupName ?? undefined,
      counterparty: entry.counterparty ?? undefined,
      reference: entry.reference ?? undefined,
      receiptUrl: entry.receiptUrl ?? undefined,
      receiptFileName: entry.receiptFileName ?? undefined,
    };
  }
}
