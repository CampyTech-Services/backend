import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Blog, BlogContent } from '@mod/blog/domain';
import { BlogRepositoryOutputPortService, BlogSearchParams, BlogViewResult } from '@mod/blog/application/ports/outbound/blog-repository-outbound-port.service';
import { PaginationResult } from '@/common/types';

const blogSelect = {
  id: true,
  title: true,
  slug: true,
  featuredImage: true,
  excerpt: true,
  viewCount: true,
  status: true,
  content: false,
  publishedAt: true,
  sourceUrl: true,
  sourceName: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  authorId: true,
  createdAt: true,
  updatedAt: true,
  tags: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  author: {
    select: {
      id: true,
      name: true,
      displayName: true,
    },
  },
} as const;

function getPublicPublishedWhere(): Prisma.BlogWhereInput {
  return {
    status: 'PUBLISHED',
    OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
  };
}

/**
 * Adapter repository for blog outbound port using Prisma.
 */
@Injectable()
export class BlogOutboundAdapterRepository implements BlogRepositoryOutputPortService {
  constructor(private readonly prisma: PrismaService) {}

  async create(blog: Blog): Promise<Blog> {
    const createdBlog = await this.prisma.blog.create({
      data: {
        id: blog.id,
        title: blog.title,
        slug: blog.slug,
        featuredImage: blog.featuredImage,
        content: blog.content as Prisma.InputJsonValue,
        excerpt: blog.excerpt,
        viewCount: blog.viewCount,
        status: blog.status,
        publishedAt: blog.publishedAt,
        sourceUrl: blog.sourceUrl,
        sourceName: blog.sourceName,
        categoryId: blog.categoryId,
        authorId: blog.authorId,
        tags: blog.tagIds.length ? { connect: blog.tagIds.map((tagId) => ({ id: tagId })) } : undefined,
      },
      include: { tags: true },
    });

    return this.toDomain(createdBlog);
  }

  async findById(id: string): Promise<Blog | null> {
    const blog = await this.prisma.blog.findUnique({ where: { id }, include: { tags: true } });
    return blog ? this.toDomain(blog) : null;
  }

  async findAll(page = 1, limit = 10): Promise<PaginationResult<Blog>> {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.blog.findMany({
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        select: { ...blogSelect, content: true },
      }),
      this.prisma.blog.count(),
    ]);
    return {
      items: items.map((item) => this.toDomain(item)),
      total,
      page,
      limit,
    };
  }

  async mapSEO() {
    const items = await this.prisma.blog.findMany({
      select: { ...blogSelect, content: true },
    });

    return {
      items: items.map((item) => this.toDomain(item)),
    };
  }

  async findPublished(page = 1, limit = 10): Promise<PaginationResult<Blog>> {
    const skip = (page - 1) * limit;
    const where = getPublicPublishedWhere();
    this.prisma.$transaction([]);
    const [items, total] = await Promise.all([
      this.prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        select: blogSelect,
      }),
      this.prisma.blog.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDomain(item)),
      total,
      page,
      limit,
    };
  }

  async searchPublished(params: BlogSearchParams): Promise<PaginationResult<Blog>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const skip = (page - 1) * limit;
    const query = params.query?.trim();
    const andFilters: Prisma.BlogWhereInput[] = [getPublicPublishedWhere()];

    if (params.categoryId) {
      andFilters.push({ categoryId: params.categoryId });
    } else if (params.categorySlug && params.categorySlug !== 'all') {
      andFilters.push({ category: { slug: params.categorySlug } });
    }

    if (query) {
      andFilters.push({
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { slug: { contains: query, mode: 'insensitive' } },
          { excerpt: { contains: query, mode: 'insensitive' } },
          { category: { name: { contains: query, mode: 'insensitive' } } },
          { category: { slug: { contains: query, mode: 'insensitive' } } },
          { tags: { some: { name: { contains: query, mode: 'insensitive' } } } },
          { tags: { some: { slug: { contains: query, mode: 'insensitive' } } } },
          { author: { name: { contains: query, mode: 'insensitive' } } },
          { author: { displayName: { contains: query, mode: 'insensitive' } } },
        ],
      });
    }

    const where = { AND: andFilters };
    const [items, total] = await Promise.all([
      this.prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        select: blogSelect,
      }),
      this.prisma.blog.count({ where }),
    ]);

    return {
      items: items.map((item) => this.toDomain(item)),
      total,
      page,
      limit,
    };
  }

  async recordView(slug: string, visitorKey: string, dayKey: string): Promise<BlogViewResult | null> {
    const blog = await this.prisma.blog.findFirst({
      where: { slug, ...getPublicPublishedWhere() },
      select: { id: true, slug: true, viewCount: true },
    });

    if (!blog) {
      return null;
    }

    try {
      const updatedBlog = await this.prisma.$transaction(async (transaction) => {
        await transaction.blogView.create({
          data: {
            blogId: blog.id,
            visitorKey,
            dayKey,
          },
        });

        return transaction.blog.update({
          where: { id: blog.id },
          data: {
            viewCount: {
              increment: 1,
            },
          },
          select: {
            slug: true,
            viewCount: true,
          },
        });
      });

      return {
        slug: updatedBlog.slug,
        views: updatedBlog.viewCount,
        counted: true,
      };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        const currentBlog = await this.prisma.blog.findUnique({
          where: { id: blog.id },
          select: { slug: true, viewCount: true },
        });

        return currentBlog
          ? {
              slug: currentBlog.slug,
              views: currentBlog.viewCount,
              counted: false,
            }
          : null;
      }

      throw error;
    }
  }

  async findBySlug(slug: string): Promise<Blog | null> {
    const blog = await this.prisma.blog.findFirst({ where: { slug }, include: { tags: true } });
    return blog ? this.toDomain(blog) : null;
  }

  async findPublishedBySlug(slug: string): Promise<Blog | null> {
    const blog = await this.prisma.blog.findFirst({
      where: { slug, ...getPublicPublishedWhere() },
      select: {
        ...blogSelect,
        content: true,
        authorId: false,
        author: { select: { id: true, name: true, displayName: true } },
      },
    });
    return blog ? this.toDomain(blog) : null;
  }

  async findByCategoryId(categoryId: string): Promise<Blog[]> {
    const blogs = await this.prisma.blog.findMany({ where: { categoryId }, include: { tags: true } });
    return blogs.map((blog) => this.toDomain(blog));
  }

  async findPublishedByCategoryId(categoryId: string): Promise<Blog[]> {
    const blogs = await this.prisma.blog.findMany({
      where: { categoryId, ...getPublicPublishedWhere() },
      select: { ...blogSelect, content: true },
    });
    return blogs.map((blog) => this.toDomain(blog));
  }

  async update(id: string, blog: Partial<Blog>): Promise<Blog> {
    const updatedBlog = await this.prisma.blog.update({
      where: { id },
      data: {
        title: blog.title,
        slug: blog.slug,
        featuredImage: blog.featuredImage,
        content: blog.content as Prisma.InputJsonValue,
        excerpt: blog.excerpt,
        viewCount: blog.viewCount,
        status: blog.status,
        publishedAt: blog.publishedAt,
        sourceUrl: blog.sourceUrl,
        sourceName: blog.sourceName,
        categoryId: blog.categoryId,
        authorId: blog.authorId,
        tags: blog.tagIds ? { set: blog.tagIds.map((tagId) => ({ id: tagId })) } : undefined,
      },
      include: { tags: true },
    });

    return this.toDomain(updatedBlog);
  }

  async delete(id: string): Promise<boolean> {
    await this.prisma.blog.delete({ where: { id } });
    return true;
  }

  private toDomain(blog: {
    id: string;
    title: string;
    slug: string;
    featuredImage: string;
    content?: BlogContent;
    excerpt: string | null;
    viewCount?: number | null;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    publishedAt?: Date | null;
    sourceUrl?: string | null;
    sourceName?: string | null;
    categoryId: string;
    authorId?: string;
    tags?: Array<{ id: string; name?: string; slug?: string }>;
    category?: Record<string, string>;
    createdAt: Date;
    updatedAt: Date;
    author?: Record<string, string>;
  }): Blog {
    return new Blog({
      id: blog.id,
      title: blog.title,
      slug: blog.slug,
      featuredImage: blog.featuredImage,
      content: blog.content,
      excerpt: blog.excerpt ?? undefined,
      viewCount: blog.viewCount ?? 0,
      status: blog.status,
      publishedAt: blog.publishedAt ?? undefined,
      sourceUrl: blog.sourceUrl ?? undefined,
      sourceName: blog.sourceName ?? undefined,
      categoryId: blog.categoryId,
      authorId: blog.authorId,
      author: blog.author,
      category: blog.category,
      tags: blog.tags,
      tagIds: blog.tags?.map((tag) => tag.id) ?? [],
      createdAt: blog.createdAt,
      updatedAt: blog.updatedAt,
    });
  }
}
