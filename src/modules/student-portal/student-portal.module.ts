import { Module } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { AuthModule } from '@/modules/auth/auth.module';
import { StudentPlatformModule } from '@/modules/student-platform/student-platform.module';
import { StudentPortalInboundPortService } from './application/ports/inbound';
import {
  StudentAuthTokenOutboundPortService,
  StudentPasswordHashOutboundPortService,
  StudentPortalAccessPolicyOutboundPortService,
  StudentPortalRepositoryOutboundPortService,
} from './application/ports/outbound';
import { StudentPortalService } from './application/services/student-portal.service';
import { StudentPortalRepositoryAdapter } from './infrastructure/persistence/orm/repositories/student-portal.repository';
import { StudentPlatformFeatureAccessPolicyAdapter } from './infrastructure/policy/student-platform-feature-access-policy.adapter';
import { StudentAuthTokenJwtAdapter } from './infrastructure/security/student-auth-token-jwt.adapter';
import { StudentPasswordHashBcryptAdapter } from './infrastructure/security/student-password-hash-bcrypt.adapter';
import { AdminStudentPortalController, PublicStudentPortalController, StudentPortalMeController } from './presenters/controllers/student-portal.controller';
import { StudentAuthGuard } from './presenters/guards';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [AuthModule, StudentPlatformModule, ConfigModule],
  controllers: [PublicStudentPortalController, StudentPortalMeController, AdminStudentPortalController],
  providers: [
    StudentPortalService,
    StudentPortalRepositoryAdapter,
    StudentPasswordHashBcryptAdapter,
    StudentAuthTokenJwtAdapter,
    StudentPlatformFeatureAccessPolicyAdapter,
    StudentAuthGuard,
    PrismaService,
    {
      provide: StudentPortalInboundPortService,
      useExisting: StudentPortalService,
    },
    {
      provide: StudentPortalRepositoryOutboundPortService,
      useExisting: StudentPortalRepositoryAdapter,
    },
    {
      provide: StudentPasswordHashOutboundPortService,
      useExisting: StudentPasswordHashBcryptAdapter,
    },
    {
      provide: StudentAuthTokenOutboundPortService,
      useExisting: StudentAuthTokenJwtAdapter,
    },
    {
      provide: StudentPortalAccessPolicyOutboundPortService,
      useExisting: StudentPlatformFeatureAccessPolicyAdapter,
    },
  ],
  exports: [StudentPortalInboundPortService],
})
export class StudentPortalModule {}
