import { BadRequestException, Body, Controller, Get, Param, Post, Query, Req, Res } from '@nestjs/common';
import { createHash } from 'crypto';
import { Blog } from '@mod/blog/domain';
import { BlogInboundPortService } from '@mod/blog/application/ports/inbound/blog-inbound-port.service';
import { PaginationResult } from '@/common/types';

@Controller('api/blog')
export class PublicBlogController {
  constructor(private readonly blogService: BlogInboundPortService) {}

  @Get('published')
  findAll(@Query('page') pageValue?: string, @Query('limit') limitValue?: string, @Query('limt') limtValue?: string): Promise<PaginationResult<Blog>> {
    const { page, limit } = this.resolvePagination(pageValue, limitValue ?? limtValue, 10);
    return this.blogService.findPublished(page, limit);
  }
  
  @Get('affiliated')
  findAffiliated(@Query('page') pageValue?: string, @Query('limit') limitValue?: string, @Query('limt') limtValue?: string): Promise<PaginationResult<Blog>> {
    const { page, limit } = this.resolvePagination(pageValue, limitValue ?? limtValue, 10);
    return this.blogService.findPublished(page, limit);
  }

  @Get('sitemap.xml')
  async getSitemap(@Res() res: any) {
    const posts = await this.blogService.mapSEO();

    const urls = posts.items
      .map(
        (post) => `
        <url>
          <loc>https://campytech.com/blog/${post.slug}</loc>
          <lastmod>${new Date(post.updatedAt).toISOString()}</lastmod>
          <changefreq>weekly</changefreq>
          <priority>0.8</priority>
        </url>`,
      )
      .join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        <url>
          <loc>https://campytech.com</loc>
          <priority>1.0</priority>
        </url>
        ${urls}
      </urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  }

  @Get('search')
  search(
    @Query('q') query = '',
    @Query('categoryId') categoryId?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('page') pageValue?: string,
    @Query('limit') limitValue?: string,
    @Query('limt') limtValue?: string,
  ): Promise<PaginationResult<Blog>> {
    const { page, limit } = this.resolvePagination(pageValue, limitValue ?? limtValue, 20);

    return this.blogService.searchPublished({
      query,
      categoryId,
      categorySlug,
      page,
      limit,
    });
  }

  @Post('view')
  recordView(@Body('slug') slug: string, @Req() req: any) {
    if (!slug?.trim()) {
      throw new BadRequestException('Blog slug is required');
    }

    const visitorKey = this.buildVisitorKey(req);
    const dayKey = new Date().toISOString().slice(0, 10);

    return this.blogService.recordView(slug, visitorKey, dayKey);
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string): Promise<Blog | null> {
    return this.blogService.findPublishedBySlug(slug);
  }

  @Get('category/:categoryId')
  findByCategoryId(@Param('categoryId') categoryId: string): Promise<Blog[]> {
    return this.blogService.findPublishedByCategoryId(categoryId);
  }

  private resolvePagination(pageValue?: string, limitValue?: string, defaultLimit = 10): { page: number; limit: number } {
    const page = Number(pageValue ?? 1);
    const limit = Number(limitValue ?? defaultLimit);

    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }

    return { page, limit };
  }

  private buildVisitorKey(req: any): string {
    const forwardedFor = String(req?.headers?.['x-forwarded-for'] ?? '')
      .split(',')[0]
      .trim();
    const ip = forwardedFor || req?.ip || req?.socket?.remoteAddress || 'unknown-ip';
    const userAgent = req?.headers?.['user-agent'] || 'unknown-agent';

    return createHash('sha256').update(`${ip}|${userAgent}`).digest('hex');
  }
}
