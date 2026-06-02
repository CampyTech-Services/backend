import { PaginationResult } from '@/common/types';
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

/**
 * Inbound port for the student portal module.
 *
 * This abstract service defines the contract for student-facing operations
 * including authentication (OTP & login), profile management, admission
 * applications, consultation bookings, course enrollments, marketplace
 * listings/orders, and blog interactions. It also exposes admin operations
 * for managing students, applications, consultations, marketplace items,
 * and email communications.
 */
export abstract class StudentPortalInboundPortService {
  /**
   * Request an OTP to be sent to the student's email address.
   * Used for email verification during signup or login flows.
   */
  abstract requestEmailOtp(dto: StudentEmailOtpRequestDto): Promise<unknown>;

  /**
   * Register a new student account with the provided credentials and profile info.
   * Returns authentication tokens upon successful registration.
   */
  abstract register(dto: StudentRegisterDto): Promise<StudentAuthResponse>;

  /**
   * Authenticate an existing student and return login tokens.
   */
  abstract login(dto: StudentLoginDto): Promise<StudentAuthResponse>;

  /**
   * Fetch the authenticated student's profile information by their id.
   */
  abstract me(studentId: string): Promise<StudentProfileResponse>;

  /**
   * Submit an admission application for a school/course.
   */
  abstract submitAdmissionApplication(studentId: string, dto: AdmissionApplicationDto): Promise<unknown>;

  /**
   * List all admission applications submitted by the authenticated student.
   */
  abstract listMyAdmissionApplications(studentId: string): Promise<PaginationResult<unknown>>;

  /**
   * Book a consultation session. `studentId` may be undefined for public/guest bookings.
   */
  abstract bookConsultation(studentId: string | undefined, dto: ConsultationBookingDto): Promise<unknown>;

  /**
   * Enroll a student in a course.
   */
  abstract enrollCourse(studentId: string, courseId: string): Promise<unknown>;

  /**
   * List all courses the student is enrolled in.
   */
  abstract listMyCourseEnrollments(studentId: string): Promise<unknown[]>;

  /**
   * Create a new marketplace listing to sell items or services.
   */
  abstract createMarketplaceListing(studentId: string, dto: MarketplaceListingDto): Promise<unknown>;

  /**
   * List all available marketplace listings with optional pagination.
   */
  abstract listMarketplaceListings(page?: number, limit?: number): Promise<PaginationResult<unknown>>;

  /**
   * List only the marketplace listings created by the authenticated student.
   */
  abstract listMyMarketplaceListings(studentId: string): Promise<PaginationResult<unknown>>;

  /**
   * Create a marketplace order (purchase) for a specific listing.
   */
  abstract createMarketplaceOrder(studentId: string, listingId: string, dto: MarketplaceOrderDto): Promise<unknown>;

  /**
   * List all marketplace orders (purchases) made by the authenticated student.
   */
  abstract listMyMarketplaceOrders(studentId: string): Promise<PaginationResult<unknown>>;

  /**
   * List all marketplace sales (orders on the student's listings) by the authenticated student.
   */
  abstract listMyMarketplaceSales(studentId: string): Promise<PaginationResult<unknown>>;

  /**
   * Save a blog post to the student's reading list.
   */
  abstract saveBlog(studentId: string, blogId: string): Promise<unknown>;

  /**
   * Remove a blog post from the student's saved list.
   */
  abstract unsaveBlog(studentId: string, blogId: string): Promise<boolean>;

  /**
   * List all blog posts saved by the authenticated student.
   */
  abstract listSavedBlogs(studentId: string): Promise<PaginationResult<unknown>>;

  /**
   * Admin operation: List all registered students with optional filtering
   * (search, profile status, email verification status).
   */
  abstract adminListStudents(page: number, limit: number, filters?: { search?: string; profileStatus?: string; emailVerified?: boolean }): Promise<PaginationResult<StudentProfileResponse>>;

  /**
   * Admin operation: Update a student's verification status (e.g., email verified, phone verified).
   */
  abstract adminUpdateStudentVerification(id: string, dto: UpdateStudentVerificationDto): Promise<StudentProfileResponse>;

  /**
   * Admin operation: List all admission applications across all students.
   */
  abstract adminListAdmissionApplications(page: number, limit: number): Promise<PaginationResult<unknown>>;

  /**
   * Admin operation: Update the status of an admission application (approve, reject, pending, etc).
   */
  abstract adminUpdateAdmissionStatus(id: string, dto: UpdateAdmissionStatusDto): Promise<unknown>;

  /**
   * Admin operation: List all consultation bookings.
   */
  abstract adminListConsultationBookings(page: number, limit: number): Promise<PaginationResult<unknown>>;

  /**
   * Admin operation: Update the status of a consultation booking (approved, declined, completed, etc).
   */
  abstract adminUpdateConsultationBookingStatus(id: string, dto: UpdateConsultationBookingStatusDto): Promise<unknown>;

  /**
   * Admin operation: List all marketplace listings across all students.
   */
  abstract adminListMarketplaceListings(page: number, limit: number): Promise<PaginationResult<unknown>>;

  /**
   * Admin operation: Update the status of a marketplace listing (active, suspended, removed, etc).
   */
  abstract adminUpdateMarketplaceListingStatus(id: string, dto: UpdateMarketplaceListingStatusDto): Promise<unknown>;

  /**
   * Admin operation: List all marketplace orders/transactions.
   */
  abstract adminListMarketplaceOrders(page: number, limit: number): Promise<PaginationResult<unknown>>;

  /**
   * Admin operation: Update the status of a marketplace order (confirmed, cancelled, completed, etc).
   */
  abstract adminUpdateMarketplaceOrderStatus(id: string, dto: UpdateMarketplaceOrderStatusDto): Promise<unknown>;

  /**
   * Admin operation: Send a promotional or system email to a student.
   */
  abstract adminSendStudentEmail(adminId: string, dto: StudentEmailDto): Promise<unknown>;

  /**
   * Admin operation: List all payment transactions across the platform.
   */
  abstract adminListPaymentTransactions(page: number, limit: number): Promise<PaginationResult<unknown>>;
}
