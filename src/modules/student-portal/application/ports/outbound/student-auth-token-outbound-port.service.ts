import { StudentJwtPayload } from '@/modules/student-portal/domain';

export interface StudentAccessTokenResult {
  accessToken: string;
  expiresIn: string;
}

export abstract class StudentAuthTokenOutboundPortService {
  abstract signAccessToken(payload: StudentJwtPayload): Promise<StudentAccessTokenResult>;
}
