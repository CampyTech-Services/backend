export type StudentProfileStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type AdmissionProcessingStatus = 'DRAFT' | 'SUBMITTED' | 'IN_REVIEW' | 'DOCUMENTS_REQUIRED' | 'PROCESSING' | 'OFFER_SECURED' | 'REJECTED' | 'CLOSED';
export type MarketplaceListingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'REJECTED' | 'ARCHIVED';
export type MarketplaceOrderStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
export type ConsultationBookingStatus = 'NEW' | 'CONTACTED' | 'PAID' | 'CLOSED' | 'CANCELLED';
export type StudentEmailOtpPurpose = 'REGISTER' | 'PROFILE_UPDATE';

export interface StudentEmailOtpRequestDto {
  email: string;
  purpose?: StudentEmailOtpPurpose;
}

export interface StudentRegisterDto {
  fullName: string;
  email: string;
  emailOtp: string;
  phone?: string;
  password: string;
  schoolName?: string;
  course?: string;
}

export interface StudentLoginDto {
  email: string;
  password: string;
}

export interface StudentProfileResponse {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  emailVerifiedAt?: Date;
  phone?: string;
  schoolName?: string;
  course?: string;
  stateOfOrigin?: string;
  lga?: string;
  homeAddress?: string;
  contactAddress?: string;
  waecResults?: string;
  passportUrl?: string;
  profileStatus: StudentProfileStatus;
  adminNotes?: string;
  isActive: boolean;
  audit?: {
    admissionApplications: number;
    marketplaceListings: number;
    savedBlogs: number;
    emailMessages: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentAuthResponse {
  accessToken: string;
  expiresIn: string;
  student: StudentProfileResponse;
}

export interface AdmissionApplicationDto {
  surname: string;
  otherNames: string;
  stateOfOrigin: string;
  lga: string;
  homeAddress: string;
  contactAddress: string;
  email: string;
  phone: string;
  schoolName: string;
  course: string;
  waecResults: string;
  jambScore?: number;
  passportUrl?: string;
  guardianName: string;
  guardianPhone: string;
  guardianAddress: string;
  guardianEmail: string;
  guardianStateOrigin: string;
  guardianLga: string;
  guardianRelationship: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  nextOfKinAddress: string;
  nextOfKinEmail: string;
  nextOfKinStateOrigin: string;
  nextOfKinLga: string;
  nextOfKinRelationship: string;
}

export interface ConsultationBookingDto {
  name: string;
  phone: string;
  address: string;
  email: string;
  courseSchool: string;
  waecResults: string;
  jambScore?: number;
}

export interface MarketplaceListingDto {
  title: string;
  description: string;
  price: number;
  currency?: string;
  resourceUrl?: string;
}

export interface MarketplaceOrderDto {
  quantity?: number;
  message?: string;
  contactPhone?: string;
  deliveryAddress?: string;
}

export interface StudentEmailDto {
  studentId: string;
  subject: string;
  body: string;
}

export interface UpdateStudentVerificationDto {
  profileStatus: StudentProfileStatus;
  adminNotes?: string;
}

export interface UpdateAdmissionStatusDto {
  status: AdmissionProcessingStatus;
  adminNotes?: string;
}

export interface UpdateMarketplaceListingStatusDto {
  status: MarketplaceListingStatus;
  adminNotes?: string;
}

export interface UpdateMarketplaceOrderStatusDto {
  status: MarketplaceOrderStatus;
}

export interface UpdateConsultationBookingStatusDto {
  status: ConsultationBookingStatus;
  adminNotes?: string;
}

export interface StudentJwtPayload {
  sub: string;
  email: string;
  type: 'student';
}
