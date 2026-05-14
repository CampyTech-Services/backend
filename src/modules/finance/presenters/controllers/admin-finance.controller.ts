import { Body, Controller, DefaultValuePipe, Delete, ForbiddenException, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { PaginationResult } from '@/common/types';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { isSuperAdmin } from '@mod/admin/domain';
import { CreateFinanceEntryDto, FinanceEntryGroup, FinanceEntryResponse, FinanceEntryStatus, FinanceEntryType, FinanceService, UpdateFinanceEntryDto } from '../../application/services/finance.service';
import { createFinanceEntrySchema, updateFinanceEntrySchema } from '../http/zod-schema/request/finance.schema';

@UseGuards(AdminAuthGuard)
@Controller('admin/finance')
export class AdminFinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('summary')
  summary(@Req() req: any) {
    this.assertSuperAdmin(req?.admin);
    return this.financeService.summary();
  }

  @Get()
  findAll(
    @Req() req: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(25), ParseIntPipe) limit: number,
    @Query('type') type?: FinanceEntryType,
    @Query('group') group?: FinanceEntryGroup,
    @Query('status') status?: FinanceEntryStatus,
  ): Promise<PaginationResult<FinanceEntryResponse>> {
    this.assertSuperAdmin(req?.admin);
    return this.financeService.findAll({ page, limit, type, group, status });
  }

  @Post()
  create(@Body(new ZodValidationPipe(createFinanceEntrySchema)) dto: CreateFinanceEntryDto, @Req() req: any): Promise<FinanceEntryResponse> {
    this.assertSuperAdmin(req?.admin);
    return this.financeService.create(dto, req.admin.id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(updateFinanceEntrySchema)) dto: UpdateFinanceEntryDto, @Req() req: any): Promise<FinanceEntryResponse> {
    this.assertSuperAdmin(req?.admin);
    return this.financeService.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: any): Promise<boolean> {
    this.assertSuperAdmin(req?.admin);
    return this.financeService.delete(id);
  }

  private assertSuperAdmin(admin?: { role?: string }): void {
    if (!isSuperAdmin(admin?.role)) {
      throw new ForbiddenException('Only a super admin can manage finances');
    }
  }
}
