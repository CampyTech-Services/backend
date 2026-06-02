import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';
import { PaginationResult } from '@/common/types';
import { StudentPortalRepositoryOutboundPortService } from '@/modules/student-portal/application/ports/outbound';
import {
  AdmissionApplicationDto,
  ConsultationBookingDto,
  MarketplaceOrderDto,
  MarketplaceListingDto,
  StudentProfileResponse,
  StudentRegisterDto,
  UpdateAdmissionStatusDto,
  UpdateConsultationBookingStatusDto,
  UpdateMarketplaceListingStatusDto,
  UpdateMarketplaceOrderStatusDto,
  UpdateStudentVerificationDto,
} from '@/modules/student-portal/domain';

@Injectable()
export class StudentPortalRepositoryAdapter implements StudentPortalRepositoryOutboundPortService {
  constructor(private readonly prisma: PrismaService) {}

  async createStudent(input: StudentRegisterDto & { password: string }): Promise<StudentProfileResponse & { password: string }> {
    const student = await this.prisma.studentUser.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        password: input.password,
        schoolName: input.schoolName,
        course: input.course,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    return this.toStudent(student, true);
  }

  async findStudentByEmail(email: string): Promise<(StudentProfileResponse & { password: string }) | null> {
    const student = await this.prisma.studentUser.findUnique({ where: { email } });
    return student ? this.toStudent(student, true) : null;
  }

  async findStudentById(id: string): Promise<(StudentProfileResponse & { password: string }) | null> {
    const student = await this.prisma.studentUser.findUnique({ where: { id } });
    return student ? this.toStudent(student, true) : null;
  }

  async listStudents(page = 1, limit = 25, filters: { search?: string; profileStatus?: string; emailVerified?: boolean } = {}): Promise<PaginationResult<StudentProfileResponse>> {
    const skip = (page - 1) * limit;
    const search = filters.search?.trim();
    const where = {
      ...(filters.profileStatus ? { profileStatus: filters.profileStatus as any } : {}),
      ...(filters.emailVerified !== undefined ? { emailVerified: filters.emailVerified } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search, mode: 'insensitive' as const } },
              { schoolName: { contains: search, mode: 'insensitive' as const } },
              { course: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.studentUser.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              admissionApplications: true,
              marketplaceListings: true,
              savedBlogs: true,
              emailMessages: true,
            },
          },
        },
      }),
      this.prisma.studentUser.count({ where }),
    ]);

    return { items: items.map((student) => this.toStudent(student)), total, page, limit };
  }

  async updateStudentVerification(id: string, dto: UpdateStudentVerificationDto): Promise<StudentProfileResponse> {
    const student = await this.prisma.studentUser.update({
      where: { id },
      data: {
        profileStatus: dto.profileStatus,
        adminNotes: dto.adminNotes,
      },
    });

    return this.toStudent(student);
  }

  async createEmailOtp(input: { email: string; codeHash: string; purpose: string; expiresAt: Date }): Promise<unknown> {
    return this.prisma.studentEmailOtp.create({
      data: {
        email: input.email,
        codeHash: input.codeHash,
        purpose: input.purpose as any,
        expiresAt: input.expiresAt,
      },
      select: { id: true, email: true, purpose: true, expiresAt: true, createdAt: true },
    });
  }

  async findLatestEmailOtp(email: string, purpose: string): Promise<{ id: string; codeHash: string; expiresAt: Date; consumedAt?: Date | null; attempts: number } | null> {
    return this.prisma.studentEmailOtp.findFirst({
      where: {
        email,
        purpose: purpose as any,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        codeHash: true,
        expiresAt: true,
        consumedAt: true,
        attempts: true,
      },
    });
  }

  async consumeEmailOtp(id: string): Promise<void> {
    await this.prisma.studentEmailOtp.update({
      where: { id },
      data: { consumedAt: new Date() },
    });
  }

  async incrementEmailOtpAttempts(id: string): Promise<void> {
    await this.prisma.studentEmailOtp.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  }

  async createAdmissionApplication(userId: string, dto: AdmissionApplicationDto): Promise<unknown> {
    const application = await this.prisma.admissionApplication.create({
      data: {
        ...dto,
        userId,
        jambScore: dto.jambScore === undefined ? undefined : Number(dto.jambScore),
      },
    });

    await this.prisma.studentUser.update({
      where: { id: userId },
      data: {
        schoolName: dto.schoolName,
        course: dto.course,
        stateOfOrigin: dto.stateOfOrigin,
        lga: dto.lga,
        homeAddress: dto.homeAddress,
        contactAddress: dto.contactAddress,
        waecResults: dto.waecResults,
        passportUrl: dto.passportUrl,
      },
    });

    return application;
  }

  async listAdmissionApplications(userId?: string, page = 1, limit = 25): Promise<PaginationResult<unknown>> {
    const skip = (page - 1) * limit;
    const where = userId ? { userId } : {};
    const [items, total] = await Promise.all([
      this.prisma.admissionApplication.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, fullName: true, email: true, phone: true, profileStatus: true } } },
      }),
      this.prisma.admissionApplication.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async updateAdmissionStatus(id: string, dto: UpdateAdmissionStatusDto): Promise<unknown> {
    return this.prisma.admissionApplication.update({
      where: { id },
      data: {
        status: dto.status,
        adminNotes: dto.adminNotes,
      },
    });
  }

  async createConsultationBooking(userId: string | undefined, dto: ConsultationBookingDto): Promise<unknown> {
    return this.prisma.consultationBooking.create({
      data: {
        ...dto,
        userId,
        jambScore: dto.jambScore === undefined ? undefined : Number(dto.jambScore),
      },
    });
  }

  async listConsultationBookings(page = 1, limit = 25): Promise<PaginationResult<unknown>> {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.consultationBooking.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, fullName: true, email: true, profileStatus: true } } },
      }),
      this.prisma.consultationBooking.count(),
    ]);

    return { items, total, page, limit };
  }

  async updateConsultationBookingStatus(id: string, dto: UpdateConsultationBookingStatusDto): Promise<unknown> {
    return this.prisma.consultationBooking.update({
      where: { id },
      data: { status: dto.status, adminNotes: dto.adminNotes },
    });
  }

  async enrollCourse(userId: string, courseId: string): Promise<unknown> {
    const course = await this.prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });

    if (!course) {
      throw new NotFoundException('Course was not found');
    }

    return this.prisma.studentCourseEnrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { status: 'ENROLLED' },
      create: { userId, courseId },
      include: { course: true },
    });
  }

  async listCourseEnrollments(userId: string): Promise<unknown[]> {
    return this.prisma.studentCourseEnrollment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { course: true },
    });
  }

  async createMarketplaceListing(userId: string, dto: MarketplaceListingDto): Promise<unknown> {
    return this.prisma.marketplaceListing.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        price: Number(dto.price),
        currency: dto.currency || 'NGN',
        resourceUrl: dto.resourceUrl,
      },
    });
  }

  async listMarketplaceListings(options: { userId?: string; publicOnly?: boolean; page?: number; limit?: number }): Promise<PaginationResult<unknown>> {
    const page = options.page || 1;
    const limit = options.limit || 25;
    const skip = (page - 1) * limit;
    const where = {
      ...(options.userId ? { userId: options.userId } : {}),
      ...(options.publicOnly ? { status: 'ACTIVE' as const } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.marketplaceListing.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, fullName: true, schoolName: true, course: true, profileStatus: true } } },
      }),
      this.prisma.marketplaceListing.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async updateMarketplaceListingStatus(id: string, dto: UpdateMarketplaceListingStatusDto): Promise<unknown> {
    return this.prisma.marketplaceListing.update({
      where: { id },
      data: { status: dto.status, adminNotes: dto.adminNotes },
    });
  }

  async createMarketplaceOrder(buyerId: string, listingId: string, dto: MarketplaceOrderDto): Promise<unknown> {
    const listing = await this.prisma.marketplaceListing.findFirst({
      where: { id: listingId, status: 'ACTIVE' },
      select: {
        id: true,
        userId: true,
        price: true,
        currency: true,
        title: true,
      },
    });

    if (!listing) {
      throw new NotFoundException('Marketplace listing was not found');
    }

    if (listing.userId === buyerId) {
      throw new BadRequestException('You cannot order your own marketplace listing');
    }

    return this.prisma.marketplaceOrder.create({
      data: {
        listingId,
        buyerId,
        sellerId: listing.userId,
        quantity: dto.quantity || 1,
        priceSnapshot: listing.price,
        currency: listing.currency,
        message: dto.message?.trim() || undefined,
        contactPhone: dto.contactPhone?.trim() || undefined,
        deliveryAddress: dto.deliveryAddress?.trim() || undefined,
      },
      include: {
        listing: true,
        buyer: { select: { id: true, fullName: true, email: true, phone: true } },
        seller: { select: { id: true, fullName: true, email: true, phone: true, schoolName: true, course: true } },
      },
    });
  }

  async listMarketplaceOrders(options: { buyerId?: string; sellerId?: string; page?: number; limit?: number }): Promise<PaginationResult<unknown>> {
    const page = options.page || 1;
    const limit = options.limit || 25;
    const skip = (page - 1) * limit;
    const where = {
      ...(options.buyerId ? { buyerId: options.buyerId } : {}),
      ...(options.sellerId ? { sellerId: options.sellerId } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.marketplaceOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          listing: true,
          buyer: { select: { id: true, fullName: true, email: true, phone: true, schoolName: true, course: true } },
          seller: { select: { id: true, fullName: true, email: true, phone: true, schoolName: true, course: true } },
        },
      }),
      this.prisma.marketplaceOrder.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async updateMarketplaceOrderStatus(id: string, dto: UpdateMarketplaceOrderStatusDto): Promise<unknown> {
    return this.prisma.marketplaceOrder.update({
      where: { id },
      data: { status: dto.status },
      include: {
        listing: true,
        buyer: { select: { id: true, fullName: true, email: true, phone: true } },
        seller: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });
  }

  async saveBlog(userId: string, blogId: string): Promise<unknown> {
    const blog = await this.prisma.blog.findFirst({
      where: { id: blogId, status: 'PUBLISHED' },
      select: { id: true },
    });

    if (!blog) {
      throw new NotFoundException('Published blog was not found');
    }

    return this.prisma.studentSavedBlog.upsert({
      where: { userId_blogId: { userId, blogId } },
      update: {},
      create: { userId, blogId },
      include: this.savedBlogInclude(),
    });
  }

  async unsaveBlog(userId: string, blogId: string): Promise<boolean> {
    await this.prisma.studentSavedBlog.deleteMany({
      where: { userId, blogId },
    });
    return true;
  }

  async listSavedBlogs(userId: string, page = 1, limit = 50): Promise<PaginationResult<unknown>> {
    const skip = (page - 1) * limit;
    const where = { userId };
    const [items, total] = await Promise.all([
      this.prisma.studentSavedBlog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: this.savedBlogInclude(),
      }),
      this.prisma.studentSavedBlog.count({ where }),
    ]);

    return {
      items: items.map((savedBlog) => this.toSavedBlog(savedBlog)),
      total,
      page,
      limit,
    };
  }

  async recordStudentEmail(input: { studentId?: string; sentById?: string; subject: string; body: string; provider?: string; status: string; metadata?: unknown }): Promise<unknown> {
    return this.prisma.studentEmailMessage.create({
      data: {
        studentId: input.studentId,
        sentById: input.sentById,
        subject: input.subject,
        body: input.body,
        provider: input.provider,
        status: input.status,
        metadata: input.metadata as Prisma.InputJsonValue,
      },
    });
  }

  async listPaymentTransactions(page = 1, limit = 25): Promise<PaginationResult<unknown>> {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { studentUser: { select: { id: true, fullName: true, email: true, phone: true, profileStatus: true } } },
      }),
      this.prisma.paymentTransaction.count(),
    ]);

    return { items, total, page, limit };
  }

  private toStudent(student: any, includePassword = false): StudentProfileResponse & { password: string } {
    return {
      id: student.id,
      fullName: student.fullName,
      email: student.email,
      emailVerified: Boolean(student.emailVerified),
      emailVerifiedAt: student.emailVerifiedAt ?? undefined,
      phone: student.phone ?? undefined,
      schoolName: student.schoolName ?? undefined,
      course: student.course ?? undefined,
      stateOfOrigin: student.stateOfOrigin ?? undefined,
      lga: student.lga ?? undefined,
      homeAddress: student.homeAddress ?? undefined,
      contactAddress: student.contactAddress ?? undefined,
      waecResults: student.waecResults ?? undefined,
      passportUrl: student.passportUrl ?? undefined,
      profileStatus: student.profileStatus,
      adminNotes: student.adminNotes ?? undefined,
      isActive: student.isActive,
      audit: student._count
        ? {
            admissionApplications: student._count.admissionApplications || 0,
            marketplaceListings: student._count.marketplaceListings || 0,
            savedBlogs: student._count.savedBlogs || 0,
            emailMessages: student._count.emailMessages || 0,
          }
        : undefined,
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
      password: includePassword ? student.password : '',
    };
  }

  private savedBlogInclude() {
    return {
      blog: {
        include: {
          category: true,
          author: { select: { id: true, displayName: true, name: true } },
        },
      },
    };
  }

  private toSavedBlog(savedBlog: any) {
    const blog = savedBlog.blog || {};
    const words = String(blog.excerpt || '')
      .split(/\s+/)
      .filter(Boolean).length;

    return {
      id: blog.id,
      savedId: savedBlog.id,
      slug: blog.slug,
      title: blog.title,
      excerpt: blog.excerpt ?? '',
      image: blog.featuredImage,
      featuredImage: blog.featuredImage,
      category: blog.category?.slug || blog.category?.name || 'news',
      categoryLabel: blog.category?.name || 'News',
      author: blog.author?.displayName || blog.author?.name || 'CampyTech',
      publishedAt: blog.publishedAt ?? blog.createdAt,
      readTimeMinutes: Math.max(1, Math.ceil(words / 220)),
      views: blog.viewCount ?? 0,
      savedAt: savedBlog.createdAt,
    };
  }
}
