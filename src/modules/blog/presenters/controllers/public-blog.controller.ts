import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query, Res } from '@nestjs/common';
import { Blog } from '@mod/blog/domain';
import { BlogInboundPortService } from '@mod/blog/application/ports/inbound/blog-inbound-port.service';
import { PaginationResult } from '@/common/types';

@Controller('api/blog')
export class PublicBlogController {
  constructor(private readonly blogService: BlogInboundPortService) {}

  @Get('published')
  findAll(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number): Promise<PaginationResult<Blog>> {
    return this.blogService.findPublished(page, limit);
  }
  
  @Get('affiliated')
  findAffiliated(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number): Promise<PaginationResult<Blog>> {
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
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit?: number,
  ): Promise<PaginationResult<Blog>> {
    return this.blogService.searchPublished({
      query,
      categoryId,
      categorySlug,
      page,
      limit,
    });
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string): Promise<Blog | null> {
    return this.blogService.findPublishedBySlug(slug);
  }

  @Get('category/:categoryId')
  findByCategoryId(@Param('categoryId') categoryId: string): Promise<Blog[]> {
    return this.blogService.findPublishedByCategoryId(categoryId);
  }
}
