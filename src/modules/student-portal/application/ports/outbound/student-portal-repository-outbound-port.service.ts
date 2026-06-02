import { PaginationResult } from '@/common/types';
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

export abstract class StudentPortalRepositoryOutboundPortService {
  abstract createStudent(input: StudentRegisterDto & { password: string }): Promise<StudentProfileResponse & { password: string }>;
  abstract findStudentByEmail(email: string): Promise<(StudentProfileResponse & { password: string }) | null>;
  abstract findStudentById(id: string): Promise<(StudentProfileResponse & { password: string }) | null>;
  abstract listStudents(page: number, limit: number, filters?: { search?: string; profileStatus?: string; emailVerified?: boolean }): Promise<PaginationResult<StudentProfileResponse>>;
  abstract updateStudentVerification(id: string, dto: UpdateStudentVerificationDto): Promise<StudentProfileResponse>;
  abstract createEmailOtp(input: { email: string; codeHash: string; purpose: string; expiresAt: Date }): Promise<unknown>;
  abstract findLatestEmailOtp(email: string, purpose: string): Promise<{ id: string; codeHash: string; expiresAt: Date; consumedAt?: Date | null; attempts: number } | null>;
  abstract consumeEmailOtp(id: string): Promise<void>;
  abstract incrementEmailOtpAttempts(id: string): Promise<void>;
  abstract createAdmissionApplication(userId: string, dto: AdmissionApplicationDto): Promise<unknown>;
  abstract listAdmissionApplications(userId?: string, page?: number, limit?: number): Promise<PaginationResult<unknown>>;
  abstract updateAdmissionStatus(id: string, dto: UpdateAdmissionStatusDto): Promise<unknown>;
  abstract createConsultationBooking(userId: string | undefined, dto: ConsultationBookingDto): Promise<unknown>;
  abstract listConsultationBookings(page?: number, limit?: number): Promise<PaginationResult<unknown>>;
  abstract updateConsultationBookingStatus(id: string, dto: UpdateConsultationBookingStatusDto): Promise<unknown>;
  abstract enrollCourse(userId: string, courseId: string): Promise<unknown>;
  abstract listCourseEnrollments(userId: string): Promise<unknown[]>;
  abstract createMarketplaceListing(userId: string, dto: MarketplaceListingDto): Promise<unknown>;
  abstract listMarketplaceListings(options: { userId?: string; publicOnly?: boolean; page?: number; limit?: number }): Promise<PaginationResult<unknown>>;
  abstract updateMarketplaceListingStatus(id: string, dto: UpdateMarketplaceListingStatusDto): Promise<unknown>;
  abstract createMarketplaceOrder(buyerId: string, listingId: string, dto: MarketplaceOrderDto): Promise<unknown>;
  abstract listMarketplaceOrders(options: { buyerId?: string; sellerId?: string; page?: number; limit?: number }): Promise<PaginationResult<unknown>>;
  abstract updateMarketplaceOrderStatus(id: string, dto: UpdateMarketplaceOrderStatusDto): Promise<unknown>;
  abstract saveBlog(userId: string, blogId: string): Promise<unknown>;
  abstract unsaveBlog(userId: string, blogId: string): Promise<boolean>;
  abstract listSavedBlogs(userId: string, page?: number, limit?: number): Promise<PaginationResult<unknown>>;
  abstract recordStudentEmail(input: { studentId?: string; sentById?: string; subject: string; body: string; provider?: string; status: string; metadata?: unknown }): Promise<unknown>;
  abstract listPaymentTransactions(page?: number, limit?: number): Promise<PaginationResult<unknown>>;
}
