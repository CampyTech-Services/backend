import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { StudentAccessTokenResult, StudentAuthTokenOutboundPortService } from '@/modules/student-portal/application/ports/outbound';
import { StudentJwtPayload } from '@/modules/student-portal/domain';

@Injectable()
export class StudentAuthTokenJwtAdapter implements StudentAuthTokenOutboundPortService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async signAccessToken(payload: StudentJwtPayload): Promise<StudentAccessTokenResult> {
    const expiresIn = this.configService.get<string>('STUDENT_JWT_EXPIRES_IN') || this.configService.get<string>('JWT_EXPIRES_IN') || '7d';
    const accessToken = await this.jwtService.signAsync(payload, { expiresIn: expiresIn as any });
    return { accessToken, expiresIn };
  }
}
