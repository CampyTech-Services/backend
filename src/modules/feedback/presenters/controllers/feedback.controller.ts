import { Body, Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { PaginationResult } from '@/common/types';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { FeedbackPriority, FeedbackResponse, FeedbackService, FeedbackStatus, UpdateFeedbackDto } from '../../application/services/feedback.service';
import { createFeedbackSchema, updateFeedbackSchema } from '../http/zod-schema/request/feedback.schema';

@Controller('feedback')
export class PublicFeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createFeedbackSchema)) body: Parameters<FeedbackService['create']>[0]) {
    return this.feedbackService.create(body);
  }
}

@UseGuards(AdminAuthGuard)
@Controller('admin/feedback')
export class AdminFeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('summary')
  summary(@Req() _req: any) {
    return this.feedbackService.summary();
  }

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('status') status?: FeedbackStatus,
    @Query('priority') priority?: FeedbackPriority,
  ): Promise<PaginationResult<FeedbackResponse>> {
    return this.feedbackService.findAll({ page, limit, status, priority });
  }

  @Put(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(updateFeedbackSchema)) body: UpdateFeedbackDto): Promise<FeedbackResponse> {
    return this.feedbackService.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string): Promise<boolean> {
    return this.feedbackService.delete(id);
  }
}
