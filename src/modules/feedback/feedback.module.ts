import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { PrismaService } from '@/prisma/prisma.service';
import { FeedbackService } from './application/services/feedback.service';
import { AdminFeedbackController, PublicFeedbackController } from './presenters/controllers/feedback.controller';

@Module({
  imports: [AuthModule],
  controllers: [PublicFeedbackController, AdminFeedbackController],
  providers: [FeedbackService, PrismaService],
  exports: [FeedbackService],
})
export class FeedbackModule {}
