import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformService } from './application/services/student-platform.service';
import { AdminStudentPlatformController, PublicStudentPlatformController } from './presenters/controllers/student-platform.controller';

@Module({
  imports: [AuthModule],
  controllers: [PublicStudentPlatformController, AdminStudentPlatformController],
  providers: [StudentPlatformService, PrismaService],
  exports: [StudentPlatformService],
})
export class StudentPlatformModule {}
