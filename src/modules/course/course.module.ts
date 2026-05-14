import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { PrismaService } from '@/prisma/prisma.service';
import { CourseService } from './application/services/course.service';
import { AdminCourseController, PublicCourseController } from './presenters/controllers/course.controller';

@Module({
  imports: [AuthModule],
  controllers: [PublicCourseController, AdminCourseController],
  providers: [CourseService, PrismaService],
  exports: [CourseService],
})
export class CourseModule {}
