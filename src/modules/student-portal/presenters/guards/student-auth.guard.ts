import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StudentPortalRepositoryOutboundPortService } from '@/modules/student-portal/application/ports/outbound';
import { StudentJwtPayload } from '@/modules/student-portal/domain';

@Injectable()
export class StudentAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly repository: StudentPortalRepositoryOutboundPortService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; student?: unknown }>();
    const token = this.extractBearerToken(request.headers.authorization);

    if (!token) {
      throw new UnauthorizedException('Student access token is required');
    }

    let payload: StudentJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<StudentJwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired student access token');
    }

    if (!payload.sub || payload.type !== 'student') {
      throw new UnauthorizedException('Invalid student access token payload');
    }

    const student = await this.repository.findStudentById(payload.sub);

    if (!student || !student.isActive) {
      throw new UnauthorizedException('Student account is inactive or unavailable');
    }

    request.student = student;
    return true;
  }

  private extractBearerToken(authorizationHeader?: string): string | null {
    if (!authorizationHeader) return null;

    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    return token;
  }
}
