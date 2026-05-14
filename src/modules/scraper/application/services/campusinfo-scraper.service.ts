import { BadRequestException, Injectable } from '@nestjs/common';
import axios from 'axios';
import { Prisma } from '@/prisma/generated/prisma/client.js';
import { PrismaService } from '@/prisma/prisma.service';

export type ScraperSourceKey = 'CAMPUSINFO' | 'SCHOLARSHIP_REGION' | 'OPPORTUNITIES_FOR_AFRICANS' | 'TECHCABAL' | 'CUSTOM';

interface ScraperSourceConfig {
  key: ScraperSourceKey;
  name: string;
  homeUrl: string;
  domains: string[];
  defaultCategory: string;
  defaultImage: string;
  articlePathPattern?: RegExp;
  excludedPathPattern: RegExp;
}

const SOURCE_CONFIGS: Record<Exclude<ScraperSourceKey, 'CUSTOM'>, ScraperSourceConfig> = {
  CAMPUSINFO: {
    key: 'CAMPUSINFO',
    name: 'CampusInfo',
    homeUrl: 'https://www.campusinfo.com.ng/',
    domains: ['www.campusinfo.com.ng', 'campusinfo.com.ng'],
    defaultCategory: 'Education News',
    defaultImage: 'https://www.campusinfo.com.ng/favicon.ico',
    articlePathPattern: /^\/[a-z0-9][a-z0-9-]+\/$/i,
    excludedPathPattern: /\/(?:category|tag|page|about-us|contact-us|privacy-policy|terms-and-conditions|cookie-policy|dmca-policy|disclaimer)\//i,
  },
  SCHOLARSHIP_REGION: {
    key: 'SCHOLARSHIP_REGION',
    name: 'Scholarship Region',
    homeUrl: 'https://www.scholarshipregion.com/',
    domains: ['www.scholarshipregion.com', 'scholarshipregion.com'],
    defaultCategory: 'Scholarships',
    defaultImage: 'https://www.scholarshipregion.com/favicon.ico',
    excludedPathPattern: /\/(?:category|tag|page|about|contact|privacy|terms|advertise|newsletter|wp-content|wp-json)\b/i,
  },
  OPPORTUNITIES_FOR_AFRICANS: {
    key: 'OPPORTUNITIES_FOR_AFRICANS',
    name: 'Opportunities for Africans',
    homeUrl: 'https://www.opportunitiesforafricans.com/',
    domains: ['www.opportunitiesforafricans.com', 'opportunitiesforafricans.com'],
    defaultCategory: 'Opportunities',
    defaultImage: 'https://www.opportunitiesforafricans.com/favicon.ico',
    excludedPathPattern: /\/(?:category|tag|page|about|contact|privacy|terms|advertise|newsletter|wp-content|wp-json)\b/i,
  },
  TECHCABAL: {
    key: 'TECHCABAL',
    name: 'TechCabal',
    homeUrl: 'https://techcabal.com/',
    domains: ['techcabal.com', 'www.techcabal.com'],
    defaultCategory: 'Technology',
    defaultImage: 'https://techcabal.com/favicon.ico',
    excludedPathPattern: /\/(?:category|tag|page|about|contact|privacy|terms|advertise|newsletter|events|wp-content|wp-json)\b/i,
  },
};

interface ParsedExternalArticle {
  title: string;
  slug: string;
  excerpt?: string;
  categoryName: string;
  featuredImage: string;
  publishedAt?: Date;
  content: Prisma.InputJsonValue;
  sourceUrl: string;
}

export interface CampusInfoImportOptions {
  authorId: string;
  categoryId?: string;
  sourceKey?: ScraperSourceKey;
  sourceUrl?: string;
  limit?: number;
}

export interface CampusInfoImportResult {
  imported: number;
  skipped: number;
  failed: number;
  sourceName: string;
  drafts: Array<{
    id: string;
    title: string;
    slug: string;
    sourceUrl?: string | null;
  }>;
  errors: Array<{
    sourceUrl: string;
    message: string;
  }>;
}

@Injectable()
export class CampusInfoScraperService {
  constructor(private readonly prisma: PrismaService) {}

  async importDrafts(options: CampusInfoImportOptions): Promise<CampusInfoImportResult> {
    const authorId = this.requireText(options.authorId, 'authorId');
    const limit = Math.min(Math.max(Number(options.limit ?? 10), 1), 30);
    const source = this.resolveSource(options.sourceKey, options.sourceUrl);
    const startUrl = this.normalizeUrl(options.sourceUrl?.trim() || source.homeUrl, source.homeUrl) || source.homeUrl;

    const author = await this.prisma.admin.findUnique({
      where: { id: authorId },
      select: { id: true },
    });

    if (!author) {
      throw new BadRequestException(`Admin author with id "${authorId}" does not exist`);
    }

    if (options.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: options.categoryId },
        select: { id: true },
      });

      if (!category) {
        throw new BadRequestException(`Category with id "${options.categoryId}" does not exist`);
      }
    }

    const articleUrls = await this.resolveArticleUrls(startUrl, source, limit);
    const result: CampusInfoImportResult = {
      imported: 0,
      skipped: 0,
      failed: 0,
      sourceName: source.name,
      drafts: [],
      errors: [],
    };

    for (const sourceUrl of articleUrls) {
      try {
        if (await this.isDuplicateSourceUrl(sourceUrl)) {
          result.skipped += 1;
          continue;
        }

        const articleHtml = await this.fetchHtml(sourceUrl);
        const parsedArticle = this.parseArticle(articleHtml, sourceUrl, source);

        if (await this.isDuplicateTitle(parsedArticle.title)) {
          result.skipped += 1;
          continue;
        }

        const categoryId = options.categoryId ?? (await this.findOrCreateCategory(parsedArticle.categoryName, source.name));
        const slug = await this.createUniqueSlug(parsedArticle.slug);

        const draft = await this.prisma.blog.create({
          data: {
            title: parsedArticle.title,
            slug,
            featuredImage: parsedArticle.featuredImage,
            content: parsedArticle.content,
            excerpt: parsedArticle.excerpt,
            status: 'DRAFT',
            publishedAt: parsedArticle.publishedAt,
            sourceUrl: parsedArticle.sourceUrl,
            sourceName: source.name,
            categoryId,
            authorId,
          },
          select: {
            id: true,
            title: true,
            slug: true,
            sourceUrl: true,
          },
        });

        result.imported += 1;
        result.drafts.push(draft);
      } catch (error) {
        result.failed += 1;
        result.errors.push({
          sourceUrl,
          message: error instanceof Error ? error.message : 'Unknown import error',
        });
      }
    }

    return result;
  }

  private async resolveArticleUrls(startUrl: string, source: ScraperSourceConfig, limit: number): Promise<string[]> {
    if (this.looksLikeArticleUrl(startUrl, source)) {
      return [startUrl];
    }

    const homepageHtml = await this.fetchHtml(startUrl);
    return this.extractArticleUrls(homepageHtml, startUrl, source).slice(0, limit);
  }

  private resolveSource(sourceKey?: ScraperSourceKey, sourceUrl?: string): ScraperSourceConfig {
    if (sourceKey && sourceKey !== 'CUSTOM') {
      return SOURCE_CONFIGS[sourceKey];
    }

    if (sourceUrl) {
      try {
        const hostname = new URL(sourceUrl).hostname.replace(/^www\./, '');
        const matchingSource = Object.values(SOURCE_CONFIGS).find((config) => config.domains.some((domain) => domain.replace(/^www\./, '') === hostname));

        if (matchingSource) {
          return matchingSource;
        }
      } catch {
        throw new BadRequestException('Source URL must be valid');
      }
    }

    if (sourceKey === 'CUSTOM' && !sourceUrl) {
      throw new BadRequestException('Custom imports require a source URL');
    }

    if (sourceKey === 'CUSTOM' && sourceUrl) {
      const parsedUrl = new URL(sourceUrl);
      return {
        key: 'CUSTOM',
        name: parsedUrl.hostname.replace(/^www\./, ''),
        homeUrl: parsedUrl.origin,
        domains: [parsedUrl.hostname],
        defaultCategory: 'External Updates',
        defaultImage: `${parsedUrl.origin}/favicon.ico`,
        excludedPathPattern: /\/(?:category|tag|page|about|contact|privacy|terms|advertise|newsletter|wp-content|wp-json)\b/i,
      };
    }

    return SOURCE_CONFIGS.SCHOLARSHIP_REGION;
  }

  private async isDuplicateSourceUrl(sourceUrl: string): Promise<boolean> {
    const existingBlog = await this.prisma.blog.findUnique({
      where: { sourceUrl },
      select: { id: true },
    });

    return Boolean(existingBlog);
  }

  private async isDuplicateTitle(title: string): Promise<boolean> {
    const existingBlog = await this.prisma.blog.findFirst({
      where: { title },
      select: { id: true },
    });

    return Boolean(existingBlog);
  }

  private async fetchHtml(url: string): Promise<string> {
    const response = await axios.get<string>(url, {
      responseType: 'text',
      timeout: 20000,
      headers: {
        'User-Agent': 'CampyTechBot/1.0 (+https://campytech.com)',
      },
    });

    return response.data;
  }

  private extractArticleUrls(html: string, baseUrl: string, source: ScraperSourceConfig): string[] {
    const urls = new Set<string>();
    const linkPattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi;
    let match: RegExpExecArray | null;

    while ((match = linkPattern.exec(html))) {
      const normalizedUrl = this.normalizeUrl(match[1], baseUrl);

      if (!normalizedUrl || !this.looksLikeArticleUrl(normalizedUrl, source)) {
        continue;
      }

      urls.add(normalizedUrl);
    }

    return [...urls];
  }

  private parseArticle(html: string, sourceUrl: string, source: ScraperSourceConfig): ParsedExternalArticle {
    const rawTitle = this.extractMeta(html, 'og:title') || this.extractTagText(html, 'h1') || this.extractTagText(html, 'title');
    const title = this.cleanTitle(rawTitle, source.name);

    if (!title) {
      throw new BadRequestException(`Unable to extract title from ${sourceUrl}`);
    }

    const publishedAt = this.parseDate(this.extractMeta(html, 'article:published_time') || this.extractMeta(html, 'datePublished') || this.extractJsonLdValue(html, 'datePublished'));
    const categoryName = this.cleanText(this.extractMeta(html, 'article:section') || this.extractCategory(html)) || source.defaultCategory;
    const featuredImage = this.extractMeta(html, 'og:image') || source.defaultImage;
    const bodyBlocks = this.extractBodyBlocks(html);
    const fallbackText = this.extractMeta(html, 'description') || title;
    const blocks = bodyBlocks.length > 0 ? bodyBlocks : [{ type: 'paragraph', data: { text: fallbackText } }];
    const firstParagraphText = String(bodyBlocks.find((block) => block.type === 'paragraph')?.data?.text || '');
    const excerpt = this.cleanText(this.extractMeta(html, 'description') || firstParagraphText).slice(0, 220);

    return {
      title,
      slug: this.buildSlug(title),
      excerpt: excerpt || undefined,
      categoryName,
      featuredImage,
      publishedAt,
      content: { blocks } as unknown as Prisma.InputJsonValue,
      sourceUrl,
    };
  }

  private extractBodyBlocks(html: string): Array<{ type: string; data: Record<string, unknown> }> {
    const articleHtml = this.extractArticleHtml(html);
    const bodyHtml = articleHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
      .replace(/<form[\s\S]*?<\/form>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
    const blocks: Array<{ type: string; data: Record<string, unknown> }> = [];
    const blockPattern = /<(h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let match: RegExpExecArray | null;

    while ((match = blockPattern.exec(bodyHtml))) {
      const tagName = match[1].toLowerCase();
      const text = this.cleanText(match[2]);

      if (!this.shouldKeepBodyText(text)) {
        continue;
      }

      if (tagName === 'h2' || tagName === 'h3') {
        blocks.push({
          type: 'header',
          data: {
            text,
            level: tagName === 'h3' ? 3 : 2,
          },
        });
      } else if (tagName === 'li') {
        const previousBlock = blocks.at(-1);

        if (previousBlock?.type === 'list' && Array.isArray(previousBlock.data.items)) {
          previousBlock.data.items.push(text);
        } else {
          blocks.push({
            type: 'list',
            data: {
              style: 'unordered',
              items: [text],
            },
          });
        }
      } else {
        blocks.push({
          type: 'paragraph',
          data: { text },
        });
      }

      if (blocks.length >= 45) {
        break;
      }
    }

    return blocks;
  }

  private extractArticleHtml(html: string): string {
    return (
      html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ||
      html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ||
      html.match(/<div\b[^>]+(?:class|id)=["'][^"']*(?:post-content|entry-content|article-content|td-post-content|content-area)[^"']*["'][^>]*>[\s\S]*?<\/div>/i)?.[0] ||
      html
    );
  }

  private shouldKeepBodyText(text: string): boolean {
    if (!text || text.length < 8) {
      return false;
    }

    return !/^(share:?|copy link|written by|by |join our community|leave a comment|you may also like|popular posts|recent posts|categories|stay informed|subscribe|advertisement|related posts|read also)/i.test(text);
  }

  private extractMeta(html: string, property: string): string {
    const propertyPattern = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${this.escapeRegExp(property)}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i');
    const contentFirstPattern = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${this.escapeRegExp(property)}["'][^>]*>`, 'i');
    return this.decodeHtml(propertyPattern.exec(html)?.[1] || contentFirstPattern.exec(html)?.[1] || '');
  }

  private extractJsonLdValue(html: string, key: string): string {
    const pattern = new RegExp(`"${this.escapeRegExp(key)}"\\s*:\\s*"([^"]+)"`, 'i');
    return this.decodeHtml(pattern.exec(html)?.[1] || '');
  }

  private extractTagText(html: string, tagName: string): string {
    const pattern = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
    return this.decodeHtml(pattern.exec(html)?.[1] || '');
  }

  private extractCategory(html: string): string {
    return this.decodeHtml(html.match(/rel=["']category tag["'][^>]*>([\s\S]*?)<\/a>/i)?.[1] || html.match(/class=["'][^"']*(?:category|cat-links)[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)?.[1] || '');
  }

  private parseDate(value: string): Date | undefined {
    if (!value) {
      return undefined;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }

  private async findOrCreateCategory(name: string, sourceName: string): Promise<string> {
    const categoryName = this.cleanText(name) || 'External Updates';
    const slug = this.buildSlug(categoryName);
    const existingCategory = await this.prisma.category.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (existingCategory) {
      return existingCategory.id;
    }

    const category = await this.prisma.category.create({
      data: {
        name: categoryName,
        slug,
        description: `Imported ${categoryName} stories from ${sourceName}.`,
      },
      select: { id: true },
    });

    return category.id;
  }

  private async createUniqueSlug(slug: string): Promise<string> {
    const baseSlug = slug || `external-${Date.now()}`;
    let candidateSlug = baseSlug;
    let suffix = 2;

    while (await this.prisma.blog.findUnique({ where: { slug: candidateSlug }, select: { id: true } })) {
      candidateSlug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    return candidateSlug;
  }

  private normalizeUrl(value: string, baseUrl: string): string | null {
    try {
      const url = new URL(value, baseUrl);
      url.hash = '';
      url.search = '';
      return url.toString();
    } catch {
      return null;
    }
  }

  private looksLikeArticleUrl(url: string, source: ScraperSourceConfig): boolean {
    try {
      const parsedUrl = new URL(url);

      if (!source.domains.includes(parsedUrl.hostname)) {
        return false;
      }

      const pathname = parsedUrl.pathname;

      if (pathname === '/' || source.excludedPathPattern.test(pathname) || /\.(?:jpg|jpeg|png|gif|webp|svg|pdf|zip|xml)$/i.test(pathname)) {
        return false;
      }

      if (source.articlePathPattern) {
        return source.articlePathPattern.test(pathname);
      }

      return pathname.split('/').filter(Boolean).length >= 1;
    } catch {
      return false;
    }
  }

  private buildSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 180);
  }

  private cleanTitle(value = '', sourceName: string): string {
    return this.cleanText(value)
      .replace(new RegExp(`\\s+[-|]\\s+${this.escapeRegExp(sourceName)}\\s*$`, 'i'), '')
      .replace(/\s+[-|]\s+CampyTech Gist\s*$/i, '')
      .trim();
  }

  private cleanText(value = ''): string {
    return this.decodeHtml(value)
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private decodeHtml(value = ''): string {
    return String(value)
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#039;|&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private requireText(value: string, field: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`${field} is required`);
    }

    return normalized;
  }
}
