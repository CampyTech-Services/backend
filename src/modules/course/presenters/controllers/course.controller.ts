import { Body, Controller, DefaultValuePipe, Delete, ForbiddenException, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { PaginationResult } from '@/common/types';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { isSuperAdmin } from '@mod/admin/domain';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { CourseResponse, CourseService, CreateCourseDto, UpdateCourseDto } from '../../application/services/course.service';
import { createCourseSchema, updateCourseSchema } from '../http/zod-schema/request/course.schema';

@Controller('courses')
export class PublicCourseController {
  constructor(private readonly courseService: CourseService) {}

  @Get()
  findPublished(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<PaginationResult<CourseResponse>> {
    return this.courseService.findPublished(page, limit);
  }
}

@UseGuards(AdminAuthGuard)
@Controller('admin/courses')
export class AdminCourseController {
  constructor(private readonly courseService: CourseService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ): Promise<PaginationResult<CourseResponse>> {
    this.assertSuperAdmin(req?.admin);
    return this.courseService.findAll(page, limit);
  }

  @Post()
  create(@Req() req: any, @Body(new ZodValidationPipe(createCourseSchema)) body: CreateCourseDto): Promise<CourseResponse> {
    this.assertSuperAdmin(req?.admin);
    return this.courseService.create(body, req.admin.id);
  }

  @Put(':id')
  update(@Req() req: any, @Param('id') id: string, @Body(new ZodValidationPipe(updateCourseSchema)) body: UpdateCourseDto): Promise<CourseResponse> {
    this.assertSuperAdmin(req?.admin);
    return this.courseService.update(id, body);
  }

  @Delete(':id')
  delete(@Req() req: any, @Param('id') id: string): Promise<boolean> {
    this.assertSuperAdmin(req?.admin);
    return this.courseService.delete(id);
  }

  private assertSuperAdmin(admin?: { role?: string }): void {
    if (!isSuperAdmin(admin?.role)) {
      throw new ForbiddenException('Only a super admin can manage courses');
    }
  }
}
