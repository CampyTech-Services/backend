import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PaginationResult } from '@/common/types';
import { PrismaService } from '@/prisma/prisma.service';

export type FeedbackStatus = 'NEW' | 'UNDER_REVIEW' | 'PLANNED' | 'IN_PROGRESS' | 'SHIPPED' | 'DECLINED';
export type FeedbackPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface CreateFeedbackDto {
  name: string;
  email?: string;
  title: string;
  message: string;
  useCase?: string;
  category?: string;
}

export interface UpdateFeedbackDto {
  status?: FeedbackStatus;
  priority?: FeedbackPriority;
  adminNotes?: string;
  category?: string;
}

export interface FeedbackResponse {
  id: string;
  name: string;
  email?: string;
  title: string;
  message: string;
  useCase?: string;
  category?: string;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateFeedbackDto): Promise<Pick<FeedbackResponse, 'id' | 'status' | 'createdAt'>> {
    const feedback = await this.prisma.feedback.create({
      data: {
        name: this.requireText(dto.name, 'name'),
        email: dto.email?.trim().toLowerCase() || undefined,
        title: this.requireText(dto.title, 'title'),
        message: this.requireText(dto.message, 'message'),
        useCase: dto.useCase?.trim() || undefined,
        category: dto.category?.trim() || undefined,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    return feedback as Pick<FeedbackResponse, 'id' | 'status' | 'createdAt'>;
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    status?: FeedbackStatus;
    priority?: FeedbackPriority;
  }): Promise<PaginationResult<FeedbackResponse>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 50);

    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }

    const where = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
    };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.feedback.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toResponse(item)),
      total,
      page,
      limit,
    };
  }

  async summary(): Promise<{
    total: number;
    byStatus: Record<FeedbackStatus, number>;
    byPriority: Record<FeedbackPriority, number>;
  }> {
    const feedbackItems = await this.prisma.feedback.findMany({
      select: {
        status: true,
        priority: true,
      },
    });

    return feedbackItems.reduce(
      (summary, item) => {
        summary.total += 1;
        summary.byStatus[item.status as FeedbackStatus] += 1;
        summary.byPriority[item.priority as FeedbackPriority] += 1;
        return summary;
      },
      {
        total: 0,
        byStatus: {
          NEW: 0,
          UNDER_REVIEW: 0,
          PLANNED: 0,
          IN_PROGRESS: 0,
          SHIPPED: 0,
          DECLINED: 0,
        },
        byPriority: {
          LOW: 0,
          MEDIUM: 0,
          HIGH: 0,
          CRITICAL: 0,
        },
      },
    );
  }

  async update(id: string, dto: UpdateFeedbackDto): Promise<FeedbackResponse> {
    await this.requireFeedback(id);

    const feedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        status: dto.status,
        priority: dto.priority,
        adminNotes: dto.adminNotes !== undefined ? dto.adminNotes?.trim() || null : undefined,
        category: dto.category !== undefined ? dto.category?.trim() || null : undefined,
      },
    });

    return this.toResponse(feedback);
  }

  async delete(id: string): Promise<boolean> {
    await this.requireFeedback(id);
    await this.prisma.feedback.delete({ where: { id } });
    return true;
  }

  private async requireFeedback(id: string): Promise<void> {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback with id "${id}" not found`);
    }
  }

  private requireText(value: string, field: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`Feedback ${field} cannot be empty`);
    }

    return normalized;
  }

  private toResponse(feedback: any): FeedbackResponse {
    return {
      ...feedback,
      email: feedback.email ?? undefined,
      useCase: feedback.useCase ?? undefined,
      category: feedback.category ?? undefined,
      adminNotes: feedback.adminNotes ?? undefined,
    };
  }
}
