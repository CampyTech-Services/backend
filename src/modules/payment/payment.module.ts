import { Module } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformModule } from '@/modules/student-platform/student-platform.module';
import { PaymentService } from './application/services/payment.service';
import { PaymentController } from './presenters/controllers/payment.controller';
import { PaymentInboundPortService } from './application/ports/inbound/payment-inbound.port.service';

@Module({
  imports: [StudentPlatformModule],
  controllers: [PaymentController],
  providers: [{ provide: PaymentService, useClass: PaymentService }, PrismaService],
})
export class PaymentModule {}
