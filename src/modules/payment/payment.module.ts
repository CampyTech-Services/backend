import { Module } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformModule } from '@/modules/student-platform/student-platform.module';
import { PaymentService } from './application/services/payment.service';
import { PaymentController } from './presenters/controllers/payment.controller';
import { PaymentInboundPortService } from './application/ports/inbound/payment-inbound.port.service';
import { PaymentProviderFactoryOutboundPortService, PaymentRepositoryOutboundPortService, ProductAccessPolicyOutboundPortService } from './application/ports/outbound';
import { PaymentRepositoryAdapter } from './infrastructure/persistence/orm/repositories/payment.repository';
import { StudentPlatformProductAccessPolicyAdapter } from './infrastructure/policy/student-platform-product-access-policy.adapter';
import { PaymentProviderFactoryAdapter } from './infrastructure/providers/payment-provider.factory';
import { SquadPaymentProviderAdapter } from './infrastructure/providers/squad/squad-payment-provider.adapter';

@Module({
  imports: [StudentPlatformModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    PaymentRepositoryAdapter,
    SquadPaymentProviderAdapter,
    PaymentProviderFactoryAdapter,
    StudentPlatformProductAccessPolicyAdapter,
    PrismaService,
    {
      provide: PaymentInboundPortService,
      useExisting: PaymentService,
    },
    {
      provide: PaymentRepositoryOutboundPortService,
      useExisting: PaymentRepositoryAdapter,
    },
    {
      provide: PaymentProviderFactoryOutboundPortService,
      useExisting: PaymentProviderFactoryAdapter,
    },
    {
      provide: ProductAccessPolicyOutboundPortService,
      useExisting: StudentPlatformProductAccessPolicyAdapter,
    },
  ],
  exports: [PaymentInboundPortService],
})
export class PaymentModule {}
