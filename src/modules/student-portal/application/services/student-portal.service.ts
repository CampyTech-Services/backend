import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { randomInt } from 'crypto';
import { EmailNotificationOutboundPortService } from '@/common/notification/application/ports/outbound';
import { LoggerPortService } from '@/common/logger';
import { PaginationResult } from '@/common/types';
import {
  STUDENT_ADMISSION_SUPPORT_FEATURE_KEY,
  STUDENT_COURSES_FEATURE_KEY,
  STUDENT_MARKETPLACE_FEATURE_KEY,
} from '@/modules/student-platform/application/services/student-platform.service';
import {
  AdmissionApplicationDto,
  ConsultationBookingDto,
  MarketplaceOrderDto,
  MarketplaceListingDto,
  StudentAuthResponse,
  StudentEmailDto,
  StudentEmailOtpRequestDto,
  StudentLoginDto,
  StudentProfileResponse,
  StudentRegisterDto,
  UpdateAdmissionStatusDto,
  UpdateConsultationBookingStatusDto,
  UpdateMarketplaceListingStatusDto,
  UpdateMarketplaceOrderStatusDto,
  UpdateStudentVerificationDto,
} from '@/modules/student-portal/domain';
import { StudentPortalInboundPortService } from '../ports/inbound';
import {
  StudentAuthTokenOutboundPortService,
  StudentPasswordHashOutboundPortService,
  StudentPortalAccessPolicyOutboundPortService,
  StudentPortalRepositoryOutboundPortService,
} from '../ports/outbound';

@Injectable()
export class StudentPortalService implements StudentPortalInboundPortService {
  private readonly context = 'StudentPortalService';

  constructor(
    private readonly repository: StudentPortalRepositoryOutboundPortService,
    private readonly passwordHash: StudentPasswordHashOutboundPortService,
    private readonly authToken: StudentAuthTokenOutboundPortService,
    private readonly accessPolicy: StudentPortalAccessPolicyOutboundPortService,
    private readonly emailNotifier: EmailNotificationOutboundPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async requestEmailOtp(dto: StudentEmailOtpRequestDto): Promise<unknown> {
    await this.accessPolicy.assertOpen();
    const email = this.normalizeEmail(dto.email);
    const purpose = dto.purpose || 'REGISTER';

    if (purpose === 'REGISTER' && (await this.repository.findStudentByEmail(email))) {
      throw new ConflictException('A student account already exists for this email');
    }

    const code = String(randomInt(1000, 10000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const codeHash = await this.passwordHash.hash(code);
    await this.repository.createEmailOtp({ email, codeHash, purpose, expiresAt });

    const result = await this.emailNotifier.send({
      to: email,
      subject: 'Your CampyTech verification code',
      text: `Your CampyTech verification code is ${code}. It expires in 10 minutes.`,
      metadata: { purpose },
    });

    this.logger.info('Student email OTP requested', this.context, {
      email,
      purpose,
      provider: result.provider,
      sent: result.sent,
    });

    return {
      sent: result.sent,
      provider: result.provider,
      expiresAt,
      ...(process.env.NODE_ENV !== 'production' ? { devCode: code } : {}),
    };
  }

  async register(dto: StudentRegisterDto): Promise<StudentAuthResponse> {
    await this.accessPolicy.assertOpen();
    const email = this.normalizeEmail(dto.email);
    const existing = await this.repository.findStudentByEmail(email);

    if (existing) {
      throw new ConflictException('A student account already exists for this email');
    }

    await this.verifyEmailOtp(email, 'REGISTER', dto.emailOtp);

    const student = await this.repository.createStudent({
      fullName: this.requireText(dto.fullName, 'fullName'),
      email,
      emailOtp: dto.emailOtp,
      phone: this.optionalText(dto.phone),
      password: await this.passwordHash.hash(this.requirePassword(dto.password)),
      schoolName: this.optionalText(dto.schoolName),
      course: this.optionalText(dto.course),
    });

    this.logger.info('Student account created', this.context, {
      studentId: student.id,
      email: student.email,
      profileStatus: student.profileStatus,
    });

    return this.toAuthResponse(student);
  }

  async login(dto: StudentLoginDto): Promise<StudentAuthResponse> {
    const email = this.normalizeEmail(dto.email);
    const student = await this.repository.findStudentByEmail(email);

    if (!student || !student.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await this.passwordHash.compare(dto.password || '', student.password);

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.toAuthResponse(student);
  }

  async me(studentId: string): Promise<StudentProfileResponse> {
    return this.toPublicStudent(await this.requireStudent(studentId));
  }

  async submitAdmissionApplication(studentId: string, dto: AdmissionApplicationDto): Promise<unknown> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_ADMISSION_SUPPORT_FEATURE_KEY);
    const student = await this.requireStudent(studentId);
    const applicationEmail = this.normalizeEmail(dto.email);

    if (applicationEmail !== student.email) {
      throw new BadRequestException('Use the verified email address on your student account');
    }

    return this.repository.createAdmissionApplication(studentId, this.normalizeAdmissionApplication(dto));
  }

  async listMyAdmissionApplications(studentId: string): Promise<PaginationResult<unknown>> {
    await this.requireStudent(studentId);
    return this.repository.listAdmissionApplications(studentId, 1, 50);
  }

  async bookConsultation(studentId: string | undefined, dto: ConsultationBookingDto): Promise<unknown> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_ADMISSION_SUPPORT_FEATURE_KEY);

    if (studentId) {
      await this.requireStudent(studentId);
    }

    return this.repository.createConsultationBooking(studentId, {
      name: this.requireText(dto.name, 'name'),
      phone: this.requireText(dto.phone, 'phone'),
      address: this.requireText(dto.address, 'address'),
      email: this.normalizeEmail(dto.email),
      courseSchool: this.requireText(dto.courseSchool, 'courseSchool'),
      waecResults: this.requireText(dto.waecResults, 'waecResults'),
      jambScore: this.optionalScore(dto.jambScore),
    });
  }

  async enrollCourse(studentId: string, courseId: string): Promise<unknown> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_COURSES_FEATURE_KEY);
    await this.requireStudent(studentId);
    return this.repository.enrollCourse(studentId, this.requireText(courseId, 'courseId'));
  }

  async listMyCourseEnrollments(studentId: string): Promise<unknown[]> {
    await this.requireStudent(studentId);
    return this.repository.listCourseEnrollments(studentId);
  }

  async createMarketplaceListing(studentId: string, dto: MarketplaceListingDto): Promise<unknown> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_MARKETPLACE_FEATURE_KEY);
    await this.requireStudent(studentId);

    return this.repository.createMarketplaceListing(studentId, {
      title: this.requireText(dto.title, 'title'),
      description: this.requireText(dto.description, 'description'),
      price: this.requireAmount(dto.price),
      currency: this.normalizeCurrency(dto.currency),
      resourceUrl: this.optionalText(dto.resourceUrl),
    });
  }

  async listMarketplaceListings(page = 1, limit = 30): Promise<PaginationResult<unknown>> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_MARKETPLACE_FEATURE_KEY);
    return this.repository.listMarketplaceListings({ publicOnly: true, page, limit });
  }

  async listMyMarketplaceListings(studentId: string): Promise<PaginationResult<unknown>> {
    await this.requireStudent(studentId);
    return this.repository.listMarketplaceListings({ userId: studentId, page: 1, limit: 50 });
  }

  async createMarketplaceOrder(studentId: string, listingId: string, dto: MarketplaceOrderDto): Promise<unknown> {
    await this.accessPolicy.assertFeatureOpen(STUDENT_MARKETPLACE_FEATURE_KEY);
    await this.requireStudent(studentId);
    return this.repository.createMarketplaceOrder(studentId, this.requireText(listingId, 'listingId'), {
      quantity: dto.quantity || 1,
      message: this.optionalText(dto.message),
      contactPhone: this.optionalText(dto.contactPhone),
      deliveryAddress: this.optionalText(dto.deliveryAddress),
    });
  }

  async listMyMarketplaceOrders(studentId: string): Promise<PaginationResult<unknown>> {
    await this.requireStudent(studentId);
    return this.repository.listMarketplaceOrders({ buyerId: studentId, page: 1, limit: 50 });
  }

  async listMyMarketplaceSales(studentId: string): Promise<PaginationResult<unknown>> {
    await this.requireStudent(studentId);
    return this.repository.listMarketplaceOrders({ sellerId: studentId, page: 1, limit: 50 });
  }

  async saveBlog(studentId: string, blogId: string): Promise<unknown> {
    await this.requireStudent(studentId);
    return this.repository.saveBlog(studentId, this.requireText(blogId, 'blogId'));
  }

  async unsaveBlog(studentId: string, blogId: string): Promise<boolean> {
    await this.requireStudent(studentId);
    return this.repository.unsaveBlog(studentId, this.requireText(blogId, 'blogId'));
  }

  async listSavedBlogs(studentId: string): Promise<PaginationResult<unknown>> {
    await this.requireStudent(studentId);
    return this.repository.listSavedBlogs(studentId, 1, 100);
  }

  adminListStudents(page: number, limit: number, filters: { search?: string; profileStatus?: string; emailVerified?: boolean } = {}): Promise<PaginationResult<StudentProfileResponse>> {
    return this.repository.listStudents(page, limit, filters);
  }

  adminUpdateStudentVerification(id: string, dto: UpdateStudentVerificationDto): Promise<StudentProfileResponse> {
    return this.repository.updateStudentVerification(id, dto);
  }

  adminListAdmissionApplications(page: number, limit: number): Promise<PaginationResult<unknown>> {
    return this.repository.listAdmissionApplications(undefined, page, limit);
  }

  adminUpdateAdmissionStatus(id: string, dto: UpdateAdmissionStatusDto): Promise<unknown> {
    return this.repository.updateAdmissionStatus(id, dto);
  }

  adminListConsultationBookings(page: number, limit: number): Promise<PaginationResult<unknown>> {
    return this.repository.listConsultationBookings(page, limit);
  }

  adminUpdateConsultationBookingStatus(id: string, dto: UpdateConsultationBookingStatusDto): Promise<unknown> {
    return this.repository.updateConsultationBookingStatus(id, dto);
  }

  adminListMarketplaceListings(page: number, limit: number): Promise<PaginationResult<unknown>> {
    return this.repository.listMarketplaceListings({ page, limit });
  }

  adminUpdateMarketplaceListingStatus(id: string, dto: UpdateMarketplaceListingStatusDto): Promise<unknown> {
    return this.repository.updateMarketplaceListingStatus(id, dto);
  }

  adminListMarketplaceOrders(page: number, limit: number): Promise<PaginationResult<unknown>> {
    return this.repository.listMarketplaceOrders({ page, limit });
  }

  adminUpdateMarketplaceOrderStatus(id: string, dto: UpdateMarketplaceOrderStatusDto): Promise<unknown> {
    return this.repository.updateMarketplaceOrderStatus(id, dto);
  }

  async adminSendStudentEmail(adminId: string, dto: StudentEmailDto): Promise<unknown> {
    const student = await this.requireStudent(dto.studentId);
    if (!student.emailVerified) {
      throw new BadRequestException('Student email has not been verified yet');
    }

    const subject = this.requireText(dto.subject, 'subject');
    const body = this.requireText(dto.body, 'body');
    const result = await this.emailNotifier.send({
      to: student.email,
      subject,
      text: body,
      metadata: {
        studentId: student.id,
        sentById: adminId,
      },
    });

    return this.repository.recordStudentEmail({
      studentId: student.id,
      sentById: adminId,
      subject,
      body,
      provider: result.provider,
      status: result.sent ? 'SENT' : 'SKIPPED',
      metadata: result,
    });
  }

  adminListPaymentTransactions(page: number, limit: number): Promise<PaginationResult<unknown>> {
    return this.repository.listPaymentTransactions(page, limit);
  }

  private async verifyEmailOtp(email: string, purpose: string, code?: string): Promise<void> {
    const normalizedCode = code?.trim();

    if (!normalizedCode || !/^\d{4}$/.test(normalizedCode)) {
      throw new BadRequestException('Enter the 4 digit email verification code');
    }

    const otp = await this.repository.findLatestEmailOtp(email, purpose);

    if (!otp || otp.consumedAt || otp.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Email verification code is invalid or expired');
    }

    if (otp.attempts >= 5) {
      throw new BadRequestException('Too many verification attempts. Request a new code');
    }

    const matches = await this.passwordHash.compare(normalizedCode, otp.codeHash);

    if (!matches) {
      await this.repository.incrementEmailOtpAttempts(otp.id);
      throw new BadRequestException('Email verification code is incorrect');
    }

    await this.repository.consumeEmailOtp(otp.id);
  }

  private async toAuthResponse(student: StudentProfileResponse & { password?: string }): Promise<StudentAuthResponse> {
    const token = await this.authToken.signAccessToken({
      sub: student.id,
      email: student.email,
      type: 'student',
    });

    return {
      ...token,
      student: this.toPublicStudent(student),
    };
  }

  private async requireStudent(studentId: string): Promise<StudentProfileResponse & { password?: string }> {
    const student = await this.repository.findStudentById(this.requireText(studentId, 'studentId'));

    if (!student || !student.isActive) {
      throw new UnauthorizedException('Student account is unavailable');
    }

    return student;
  }

  private toPublicStudent(student: StudentProfileResponse & { password?: string }): StudentProfileResponse {
    const { password, ...publicStudent } = student;
    return publicStudent;
  }

  private normalizeAdmissionApplication(dto: AdmissionApplicationDto): AdmissionApplicationDto {
    return {
      surname: this.requireText(dto.surname, 'surname'),
      otherNames: this.requireText(dto.otherNames, 'otherNames'),
      stateOfOrigin: this.requireText(dto.stateOfOrigin, 'stateOfOrigin'),
      lga: this.requireText(dto.lga, 'lga'),
      homeAddress: this.requireText(dto.homeAddress, 'homeAddress'),
      contactAddress: this.requireText(dto.contactAddress, 'contactAddress'),
      email: this.normalizeEmail(dto.email),
      phone: this.requireText(dto.phone, 'phone'),
      schoolName: this.requireText(dto.schoolName, 'schoolName'),
      course: this.requireText(dto.course, 'course'),
      waecResults: this.requireText(dto.waecResults, 'waecResults'),
      jambScore: this.optionalScore(dto.jambScore),
      passportUrl: this.optionalText(dto.passportUrl),
      guardianName: this.requireText(dto.guardianName, 'guardianName'),
      guardianPhone: this.requireText(dto.guardianPhone, 'guardianPhone'),
      guardianAddress: this.requireText(dto.guardianAddress, 'guardianAddress'),
      guardianEmail: this.normalizeEmail(dto.guardianEmail),
      guardianStateOrigin: this.requireText(dto.guardianStateOrigin, 'guardianStateOrigin'),
      guardianLga: this.requireText(dto.guardianLga, 'guardianLga'),
      guardianRelationship: this.requireText(dto.guardianRelationship, 'guardianRelationship'),
      nextOfKinName: this.requireText(dto.nextOfKinName, 'nextOfKinName'),
      nextOfKinPhone: this.requireText(dto.nextOfKinPhone, 'nextOfKinPhone'),
      nextOfKinAddress: this.requireText(dto.nextOfKinAddress, 'nextOfKinAddress'),
      nextOfKinEmail: this.normalizeEmail(dto.nextOfKinEmail),
      nextOfKinStateOrigin: this.requireText(dto.nextOfKinStateOrigin, 'nextOfKinStateOrigin'),
      nextOfKinLga: this.requireText(dto.nextOfKinLga, 'nextOfKinLga'),
      nextOfKinRelationship: this.requireText(dto.nextOfKinRelationship, 'nextOfKinRelationship'),
    };
  }

  private normalizeEmail(email?: string): string {
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new BadRequestException('A valid email is required');
    }

    return normalizedEmail;
  }

  private requirePassword(password?: string): string {
    const normalizedPassword = password?.trim();

    if (!normalizedPassword || normalizedPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    return normalizedPassword;
  }

  private requireText(value: string | undefined, field: string): string {
    const normalizedValue = value?.trim();

    if (!normalizedValue) {
      throw new BadRequestException(`${field} is required`);
    }

    return normalizedValue;
  }

  private optionalText(value?: string): string | undefined {
    return value?.trim() || undefined;
  }

  private optionalScore(value?: number): number | undefined {
    if (value === undefined || value === null || value === ('' as any)) {
      return undefined;
    }

    const score = Number(value);

    if (!Number.isInteger(score) || score < 0 || score > 400) {
      throw new BadRequestException('JAMB score must be between 0 and 400');
    }

    return score;
  }

  private requireAmount(value: number): number {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0) {
      throw new BadRequestException('Price must be zero or greater');
    }

    return amount;
  }

  private normalizeCurrency(value?: string): string {
    return (value?.trim().toUpperCase() || 'NGN').slice(0, 8);
  }
}
