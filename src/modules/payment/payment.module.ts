import { Module } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformModule } from '@/modules/student-platform/student-platform.module';
import { PaymentService } from './application/services/payment.service';
import { PaymentController } from './presenters/controllers/payment.controller';

@Module({
  imports: [StudentPlatformModule],
  controllers: [PaymentController],
  providers: [PaymentService, PrismaService],
})
export class PaymentModule {}
