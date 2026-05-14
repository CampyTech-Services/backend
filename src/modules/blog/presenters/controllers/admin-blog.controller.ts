import { Body, Controller, DefaultValuePipe, Delete, ForbiddenException, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Blog } from '@mod/blog/domain';
import { CreateBlogDto, UpdateBlogDto } from '../../application/dto';
import { BlogInboundPortService } from '@mod/blog/application/ports/inbound/blog-inbound-port.service';
import { PaginationResult } from '@/common/types';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { createBlogSchema, updateBlogSchema } from '../http/zod-schema/request';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { isSuperAdmin } from '@mod/admin/domain';

@UseGuards(AdminAuthGuard)
@Controller('admin/blog')
export class AdminBlogController {
  constructor(private readonly blogService: BlogInboundPortService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createBlogSchema)) createBlogDto: CreateBlogDto, @Req() req: any): Promise<Blog> {
    this.assertCanWriteBlog(req?.admin);
    createBlogDto.authorId = req?.admin?.id;
    return this.blogService.create(createBlogDto);
  }

  @Get('all')
  findAll(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number): Promise<PaginationResult<Blog>> {
    return this.blogService.findAll(page, limit);
  }

  @Get(':id')
  findById(@Param('id') id: string): Promise<Blog | null> {
    return this.blogService.findById(id);
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string): Promise<Blog | null> {
    return this.blogService.findBySlug(slug);
  }

  @Get('category/:categoryId')
  findByCategoryId(@Param('categoryId') categoryId: string): Promise<Blog[]> {
    return this.blogService.findByCategoryId(categoryId);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(updateBlogSchema)) updateBlogDto: UpdateBlogDto, @Req() req: any): Promise<Blog> {
    this.assertCanWriteBlog(req?.admin);
    return this.blogService.update(id, updateBlogDto);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Req() req: any): Promise<boolean> {
    this.assertCanWriteBlog(req?.admin);
    return this.blogService.delete(id);
  }

  private assertCanWriteBlog(admin?: { role?: string; isVerified?: boolean }): void {
    if (isSuperAdmin(admin?.role)) {
      return;
    }

    throw new ForbiddenException('Only a super admin can create, update, publish, or delete blogs');
  }
}
