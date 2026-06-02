import { Injectable } from '@nestjs/common';
import { StudentPlatformService } from '@/modules/student-platform/application/services/student-platform.service';
import { StudentPortalAccessPolicyOutboundPortService } from '@/modules/student-portal/application/ports/outbound';

@Injectable()
export class StudentPlatformFeatureAccessPolicyAdapter implements StudentPortalAccessPolicyOutboundPortService {
  constructor(private readonly studentPlatformService: StudentPlatformService) {}

  assertOpen(): Promise<void> {
    return this.studentPlatformService.assertFeatureEnabled();
  }

  assertFeatureOpen(featureKey: string): Promise<void> {
    return this.studentPlatformService.assertFeatureEnabled(featureKey);
  }
}
