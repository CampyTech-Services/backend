import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PaginationResult } from '@/common/types';
import { PrismaService } from '@/prisma/prisma.service';

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';

export interface CreateCourseDto {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  currency?: string;
  level?: CourseLevel;
  duration: string;
  thumbnailUrl?: string;
  outcomes: string[];
  status?: CourseStatus;
  publishedAt?: Date;
}

export type UpdateCourseDto = Partial<CreateCourseDto>;

export interface CourseResponse {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  currency: string;
  level: CourseLevel;
  duration: string;
  thumbnailUrl?: string;
  outcomes: string[];
  status: CourseStatus;
  publishedAt?: Date;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class CourseService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished(page = 1, limit = 20): Promise<PaginationResult<CourseResponse>> {
    this.assertPagination(page, limit);

    const where = {
      status: 'PUBLISHED' as const,
      OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
    };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.course.count({ where }),
    ]);

    return { items: items.map((item) => this.toResponse(item)), total, page, limit };
  }

  async findAll(page = 1, limit = 50): Promise<PaginationResult<CourseResponse>> {
    this.assertPagination(page, limit);
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }],
      }),
      this.prisma.course.count(),
    ]);

    return { items: items.map((item) => this.toResponse(item)), total, page, limit };
  }

  async create(dto: CreateCourseDto, createdById: string): Promise<CourseResponse> {
    const slug = this.normalizeSlug(dto.slug || dto.title);

    await this.assertUniqueSlug(slug);
    await this.assertAdminExists(createdById);

    const status = dto.status ?? 'DRAFT';
    const course = await this.prisma.course.create({
      data: {
        title: this.requireText(dto.title, 'title'),
        slug,
        shortDescription: this.requireText(dto.shortDescription, 'shortDescription'),
        description: this.requireText(dto.description, 'description'),
        price: this.normalizeAmount(dto.price),
        currency: this.normalizeCurrency(dto.currency),
        level: dto.level ?? 'BEGINNER',
        duration: this.requireText(dto.duration, 'duration'),
        thumbnailUrl: this.normalizeOptionalUrl(dto.thumbnailUrl),
        outcomes: this.normalizeOutcomes(dto.outcomes),
        status,
        publishedAt: this.resolvePublishedAt(dto.publishedAt, status),
        createdById,
      },
    });

    return this.toResponse(course);
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseResponse> {
    const existingCourse = await this.requireCourse(id);
    const nextSlug = dto.slug !== undefined || dto.title !== undefined ? this.normalizeSlug(dto.slug || dto.title || existingCourse.slug) : undefined;

    if (nextSlug && nextSlug !== existingCourse.slug) {
      await this.assertUniqueSlug(nextSlug, id);
    }

    const nextStatus = dto.status ?? existingCourse.status;
    const course = await this.prisma.course.update({
      where: { id },
      data: {
        title: dto.title !== undefined ? this.requireText(dto.title, 'title') : undefined,
        slug: nextSlug,
        shortDescription: dto.shortDescription !== undefined ? this.requireText(dto.shortDescription, 'shortDescription') : undefined,
        description: dto.description !== undefined ? this.requireText(dto.description, 'description') : undefined,
        price: dto.price !== undefined ? this.normalizeAmount(dto.price) : undefined,
        currency: dto.currency !== undefined ? this.normalizeCurrency(dto.currency) : undefined,
        level: dto.level,
        duration: dto.duration !== undefined ? this.requireText(dto.duration, 'duration') : undefined,
        thumbnailUrl: dto.thumbnailUrl !== undefined ? this.normalizeOptionalUrl(dto.thumbnailUrl) || null : undefined,
        outcomes: dto.outcomes !== undefined ? this.normalizeOutcomes(dto.outcomes) : undefined,
        status: dto.status,
        publishedAt: dto.publishedAt !== undefined || dto.status !== undefined ? this.resolvePublishedAt(dto.publishedAt ?? existingCourse.publishedAt, nextStatus) : undefined,
      },
    });

    return this.toResponse(course);
  }

  async delete(id: string): Promise<boolean> {
    await this.requireCourse(id);
    await this.prisma.course.delete({ where: { id } });
    return true;
  }

  private async requireCourse(id: string) {
    const course = await this.prisma.course.findUnique({ where: { id } });

    if (!course) {
      throw new NotFoundException(`Course with id "${id}" not found`);
    }

    return course;
  }

  private async assertAdminExists(adminId: string): Promise<void> {
    const admin = await this.prisma.admin.findUnique({ where: { id: adminId }, select: { id: true } });

    if (!admin) {
      throw new BadRequestException(`Admin with id "${adminId}" does not exist`);
    }
  }

  private async assertUniqueSlug(slug: string, exceptId?: string): Promise<void> {
    const existingCourse = await this.prisma.course.findUnique({ where: { slug }, select: { id: true } });

    if (existingCourse && existingCourse.id !== exceptId) {
      throw new ConflictException(`Course with slug "${slug}" already exists`);
    }
  }

  private assertPagination(page: number, limit: number): void {
    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }
  }

  private normalizeSlug(value: string): string {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 160);

    return this.requireText(slug, 'slug');
  }

  private normalizeAmount(amount: number): number {
    const normalizedAmount = Number(amount);

    if (!Number.isFinite(normalizedAmount) || normalizedAmount < 0) {
      throw new BadRequestException('Course price must be zero or greater');
    }

    return normalizedAmount;
  }

  private normalizeCurrency(currency?: string): string {
    return (currency?.trim().toUpperCase() || 'NGN').slice(0, 8);
  }

  private normalizeOutcomes(outcomes: string[]): string[] {
    const normalizedOutcomes = [...new Set((outcomes || []).map((outcome) => outcome.trim()).filter(Boolean))];

    if (!normalizedOutcomes.length) {
      throw new BadRequestException('Course outcomes must include at least one item');
    }

    return normalizedOutcomes;
  }

  private normalizeOptionalUrl(value?: string): string | undefined {
    const normalized = value?.trim();

    if (!normalized) {
      return undefined;
    }

    try {
      return new URL(normalized).toString();
    } catch {
      throw new BadRequestException('Course thumbnail URL must be valid');
    }
  }

  private resolvePublishedAt(publishedAt: Date | string | undefined, status: CourseStatus): Date | undefined {
    if (publishedAt) {
      const date = publishedAt instanceof Date ? publishedAt : new Date(publishedAt);

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException('publishedAt must be a valid date');
      }

      return date;
    }

    return status === 'PUBLISHED' ? new Date() : undefined;
  }

  private requireText(value: string, field: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`Course ${field} cannot be empty`);
    }

    return normalized;
  }

  private toResponse(course: any): CourseResponse {
    return {
      ...course,
      price: Number(course.price),
      thumbnailUrl: course.thumbnailUrl ?? undefined,
      outcomes: Array.isArray(course.outcomes) ? course.outcomes : [],
      publishedAt: course.publishedAt ?? undefined,
    };
  }
}
