import { Injectable } from '@nestjs/common';
import {
  STUDENT_ADMISSION_SUPPORT_FEATURE_KEY,
  STUDENT_MARKETPLACE_FEATURE_KEY,
  StudentPlatformService,
} from '@/modules/student-platform/application/services/student-platform.service';
import { PaymentProductType } from '@/modules/payment/domain';
import { ProductAccessPolicyOutboundPortService } from '@/modules/payment/application/ports/outbound';

@Injectable()
export class StudentPlatformProductAccessPolicyAdapter implements ProductAccessPolicyOutboundPortService {
  constructor(private readonly studentPlatformService: StudentPlatformService) {}

  async assertProductIsOpen(productType: PaymentProductType): Promise<void> {
    if (!this.studentPlatformService.isStudentPlatformPaymentProduct(productType)) {
      return;
    }

    if (productType === 'MARKETPLACE') {
      await this.studentPlatformService.assertFeatureEnabled(STUDENT_MARKETPLACE_FEATURE_KEY);
      return;
    }

    if (productType === 'ADMISSION_REPORT') {
      await this.studentPlatformService.assertFeatureEnabled(STUDENT_ADMISSION_SUPPORT_FEATURE_KEY);
      return;
    }

    await this.studentPlatformService.assertFeatureEnabled();
  }
}
