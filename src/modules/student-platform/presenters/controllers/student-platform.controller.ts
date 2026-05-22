import { Body, Controller, ForbiddenException, Get, Put, Req, UseGuards, Post } from '@nestjs/common';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { isSuperAdmin } from '@mod/admin/domain';
import { AdmissionScoreDto, OpportunityMatchDto, StudentPlatformService, StudentPlatformUpdateDto } from '../../application/services/student-platform.service';
import { admissionScoreSchema, opportunityMatchSchema, updateStudentPlatformSchema } from '../http/zod-schema/request/student-platform.schema';

@Controller('student-platform')
export class PublicStudentPlatformController {
  constructor(private readonly studentPlatformService: StudentPlatformService) {}

  @Get('status')
  status() {
    return this.studentPlatformService.getPublicStatus();
  }

  @Post('opportunities/match')
  matchOpportunities(@Body(new ZodValidationPipe(opportunityMatchSchema)) body: OpportunityMatchDto) {
    return this.studentPlatformService.matchOpportunities(body);
  }

  @Post('admission-score')
  scoreAdmission(@Body(new ZodValidationPipe(admissionScoreSchema)) body: AdmissionScoreDto) {
    return this.studentPlatformService.calculateAdmissionScore(body);
  }
}

@UseGuards(AdminAuthGuard)
@Controller('admin/student-platform')
export class AdminStudentPlatformController {
  constructor(private readonly studentPlatformService: StudentPlatformService) {}

  @Get()
  settings() {
    return this.studentPlatformService.getAdminSettings();
  }

  @Put()
  update(@Req() req: any, @Body(new ZodValidationPipe(updateStudentPlatformSchema)) body: StudentPlatformUpdateDto) {
    if (!isSuperAdmin(req?.admin?.role)) {
      throw new ForbiddenException('Only a super admin can open or close the Student Profile Economy.');
    }

    return this.studentPlatformService.updateAdminSettings(body, req?.admin?.id);
  }
}
