import { z } from 'zod';

const text = (max = 500) => z.string().trim().min(1).max(max);
const optionalText = (max = 500) => z.string().trim().max(max).optional().default('');
const email = z.string().trim().email().max(180);
const jambScore = z.coerce.number().int().min(0).max(400).optional();
const otpCode = z.string().trim().regex(/^\d{4}$/, 'Enter the 4 digit email verification code');

export const studentEmailOtpRequestSchema = z.object({
  email,
  purpose: z.enum(['REGISTER', 'PROFILE_UPDATE']).optional().default('REGISTER'),
});

export const studentRegisterSchema = z.object({
  fullName: text(160),
  email,
  emailOtp: otpCode,
  phone: optionalText(40),
  password: z.string().trim().min(8).max(160),
  schoolName: optionalText(180),
  course: optionalText(180),
});

export const studentLoginSchema = z.object({
  email,
  password: z.string().min(1).max(160),
});

export const admissionApplicationSchema = z.object({
  surname: text(100),
  otherNames: text(160),
  stateOfOrigin: text(100),
  lga: text(100),
  homeAddress: text(1000),
  contactAddress: text(1000),
  email,
  phone: text(40),
  schoolName: text(180),
  course: text(180),
  waecResults: text(2000),
  jambScore,
  passportUrl: optionalText(500),
  guardianName: text(160),
  guardianPhone: text(40),
  guardianAddress: text(1000),
  guardianEmail: email,
  guardianStateOrigin: text(100),
  guardianLga: text(100),
  guardianRelationship: text(80),
  nextOfKinName: text(160),
  nextOfKinPhone: text(40),
  nextOfKinAddress: text(1000),
  nextOfKinEmail: email,
  nextOfKinStateOrigin: text(100),
  nextOfKinLga: text(100),
  nextOfKinRelationship: text(80),
});

export const consultationBookingSchema = z.object({
  name: text(160),
  phone: text(40),
  address: text(1000),
  email,
  courseSchool: text(240),
  waecResults: text(2000),
  jambScore,
});

export const marketplaceListingSchema = z.object({
  title: text(160),
  description: text(2000),
  price: z.coerce.number().min(0),
  currency: optionalText(8),
  resourceUrl: optionalText(500),
});

export const marketplaceOrderSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(20).optional().default(1),
  message: optionalText(2000),
  contactPhone: optionalText(40),
  deliveryAddress: optionalText(1000),
});

export const updateStudentVerificationSchema = z.object({
  profileStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']),
  adminNotes: optionalText(2000),
});

export const updateAdmissionStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SUBMITTED', 'IN_REVIEW', 'DOCUMENTS_REQUIRED', 'PROCESSING', 'OFFER_SECURED', 'REJECTED', 'CLOSED']),
  adminNotes: optionalText(2000),
});

export const updateMarketplaceListingStatusSchema = z.object({
  status: z.enum(['DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'REJECTED', 'ARCHIVED']),
  adminNotes: optionalText(2000),
});

export const updateMarketplaceOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
});

export const updateConsultationBookingStatusSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'PAID', 'CLOSED', 'CANCELLED']),
  adminNotes: optionalText(2000),
});

export const studentEmailSchema = z.object({
  studentId: z.string().uuid(),
  subject: text(200),
  body: text(5000),
});
