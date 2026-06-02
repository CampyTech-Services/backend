import { Body, Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { StudentPortalInboundPortService } from '@/modules/student-portal/application/ports/inbound';
import {
  AdmissionApplicationDto,
  ConsultationBookingDto,
  MarketplaceOrderDto,
  MarketplaceListingDto,
  StudentEmailDto,
  StudentEmailOtpRequestDto,
  StudentLoginDto,
  StudentRegisterDto,
  UpdateAdmissionStatusDto,
  UpdateConsultationBookingStatusDto,
  UpdateMarketplaceListingStatusDto,
  UpdateMarketplaceOrderStatusDto,
  UpdateStudentVerificationDto,
} from '@/modules/student-portal/domain';
import { StudentAuthGuard } from '../guards';
import {
  admissionApplicationSchema,
  consultationBookingSchema,
  marketplaceOrderSchema,
  marketplaceListingSchema,
  studentEmailSchema,
  studentEmailOtpRequestSchema,
  studentLoginSchema,
  studentRegisterSchema,
  updateAdmissionStatusSchema,
  updateConsultationBookingStatusSchema,
  updateMarketplaceOrderStatusSchema,
  updateMarketplaceListingStatusSchema,
  updateStudentVerificationSchema,
} from '../http/zod-schema/request/student-portal.schema';

@Controller('student-portal')
export class PublicStudentPortalController {
  constructor(private readonly studentPortal: StudentPortalInboundPortService) {}

  @Post('auth/email-otp')
  requestEmailOtp(@Body(new ZodValidationPipe(studentEmailOtpRequestSchema)) body: StudentEmailOtpRequestDto) {
    return this.studentPortal.requestEmailOtp(body);
  }

  @Post('auth/register')
  register(@Body(new ZodValidationPipe(studentRegisterSchema)) body: StudentRegisterDto) {
    return this.studentPortal.register(body);
  }

  @Post('auth/login')
  login(@Body(new ZodValidationPipe(studentLoginSchema)) body: StudentLoginDto) {
    return this.studentPortal.login(body);
  }

  @Post('consultations')
  bookConsultation(@Body(new ZodValidationPipe(consultationBookingSchema)) body: ConsultationBookingDto) {
    return this.studentPortal.bookConsultation(undefined, body);
  }

  @Get('marketplace')
  marketplace(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number) {
    return this.studentPortal.listMarketplaceListings(page, limit);
  }
}

@UseGuards(StudentAuthGuard)
@Controller('student-portal/me')
export class StudentPortalMeController {
  constructor(private readonly studentPortal: StudentPortalInboundPortService) {}

  @Get()
  me(@Req() req: any) {
    return this.studentPortal.me(req.student.id);
  }

  @Post('admission-applications')
  submitAdmissionApplication(@Req() req: any, @Body(new ZodValidationPipe(admissionApplicationSchema)) body: AdmissionApplicationDto) {
    return this.studentPortal.submitAdmissionApplication(req.student.id, body);
  }

  @Get('admission-applications')
  listMyAdmissionApplications(@Req() req: any) {
    return this.studentPortal.listMyAdmissionApplications(req.student.id);
  }

  @Post('consultations')
  bookMyConsultation(@Req() req: any, @Body(new ZodValidationPipe(consultationBookingSchema)) body: ConsultationBookingDto) {
    return this.studentPortal.bookConsultation(req.student.id, body);
  }

  @Post('courses/:courseId/enroll')
  enrollCourse(@Req() req: any, @Param('courseId') courseId: string) {
    return this.studentPortal.enrollCourse(req.student.id, courseId);
  }

  @Get('courses')
  listMyCourses(@Req() req: any) {
    return this.studentPortal.listMyCourseEnrollments(req.student.id);
  }

  @Post('marketplace')
  createMarketplaceListing(@Req() req: any, @Body(new ZodValidationPipe(marketplaceListingSchema)) body: MarketplaceListingDto) {
    return this.studentPortal.createMarketplaceListing(req.student.id, body);
  }

  @Get('marketplace')
  listMyMarketplaceListings(@Req() req: any) {
    return this.studentPortal.listMyMarketplaceListings(req.student.id);
  }

  @Post('marketplace/:listingId/orders')
  createMarketplaceOrder(@Req() req: any, @Param('listingId') listingId: string, @Body(new ZodValidationPipe(marketplaceOrderSchema)) body: MarketplaceOrderDto) {
    return this.studentPortal.createMarketplaceOrder(req.student.id, listingId, body);
  }

  @Get('marketplace/orders')
  listMyMarketplaceOrders(@Req() req: any) {
    return this.studentPortal.listMyMarketplaceOrders(req.student.id);
  }

  @Get('marketplace/sales')
  listMyMarketplaceSales(@Req() req: any) {
    return this.studentPortal.listMyMarketplaceSales(req.student.id);
  }

  @Get('saved-blogs')
  listSavedBlogs(@Req() req: any) {
    return this.studentPortal.listSavedBlogs(req.student.id);
  }

  @Post('saved-blogs/:blogId')
  saveBlog(@Req() req: any, @Param('blogId') blogId: string) {
    return this.studentPortal.saveBlog(req.student.id, blogId);
  }

  @Delete('saved-blogs/:blogId')
  unsaveBlog(@Req() req: any, @Param('blogId') blogId: string) {
    return this.studentPortal.unsaveBlog(req.student.id, blogId);
  }
}

@UseGuards(AdminAuthGuard)
@Controller('admin/student-portal')
export class AdminStudentPortalController {
  constructor(private readonly studentPortal: StudentPortalInboundPortService) {}

  @Get('students')
  listStudents(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('profileStatus') profileStatus?: string,
    @Query('emailVerified') emailVerified?: string,
  ) {
    return this.studentPortal.adminListStudents(page, limit, {
      search,
      profileStatus,
      emailVerified: emailVerified === undefined ? undefined : ['true', '1', 'yes'].includes(String(emailVerified).toLowerCase()),
    });
  }

  @Put('students/:id/verification')
  updateStudentVerification(@Param('id') id: string, @Body(new ZodValidationPipe(updateStudentVerificationSchema)) body: UpdateStudentVerificationDto) {
    return this.studentPortal.adminUpdateStudentVerification(id, body);
  }

  @Get('admission-applications')
  listAdmissionApplications(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number) {
    return this.studentPortal.adminListAdmissionApplications(page, limit);
  }

  @Put('admission-applications/:id')
  updateAdmissionStatus(@Param('id') id: string, @Body(new ZodValidationPipe(updateAdmissionStatusSchema)) body: UpdateAdmissionStatusDto) {
    return this.studentPortal.adminUpdateAdmissionStatus(id, body);
  }

  @Get('consultations')
  listConsultationBookings(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number) {
    return this.studentPortal.adminListConsultationBookings(page, limit);
  }

  @Put('consultations/:id')
  updateConsultationBooking(@Param('id') id: string, @Body(new ZodValidationPipe(updateConsultationBookingStatusSchema)) body: UpdateConsultationBookingStatusDto) {
    return this.studentPortal.adminUpdateConsultationBookingStatus(id, body);
  }

  @Get('marketplace')
  listMarketplaceListings(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number) {
    return this.studentPortal.adminListMarketplaceListings(page, limit);
  }

  @Put('marketplace/:id')
  updateMarketplaceListing(@Param('id') id: string, @Body(new ZodValidationPipe(updateMarketplaceListingStatusSchema)) body: UpdateMarketplaceListingStatusDto) {
    return this.studentPortal.adminUpdateMarketplaceListingStatus(id, body);
  }

  @Get('marketplace-orders')
  listMarketplaceOrders(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number) {
    return this.studentPortal.adminListMarketplaceOrders(page, limit);
  }

  @Put('marketplace-orders/:id')
  updateMarketplaceOrder(@Param('id') id: string, @Body(new ZodValidationPipe(updateMarketplaceOrderStatusSchema)) body: UpdateMarketplaceOrderStatusDto) {
    return this.studentPortal.adminUpdateMarketplaceOrderStatus(id, body);
  }

  @Post('emails')
  sendStudentEmail(@Req() req: any, @Body(new ZodValidationPipe(studentEmailSchema)) body: StudentEmailDto) {
    return this.studentPortal.adminSendStudentEmail(req.admin.id, body);
  }

  @Get('transactions')
  listPaymentTransactions(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number) {
    return this.studentPortal.adminListPaymentTransactions(page, limit);
  }
}
