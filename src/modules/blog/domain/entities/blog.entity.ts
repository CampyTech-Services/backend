import { Prisma } from 'prisma/generated/prisma/client.js';

export type BlogStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type BlogContent = Prisma.JsonValue;
type BlogRelation = Record<string, string | Date | null | undefined>;

export class Blog {
  id!: string;
  title!: string;
  slug!: string;
  featuredImage!: string;
  content?: BlogContent;
  excerpt?: string;
  viewCount!: number;
  status!: BlogStatus;
  categoryId!: string;
  authorId?: string;
  tagIds!: string[];
  publishedAt?: Date;
  sourceUrl?: string;
  sourceName?: string;
  createdAt!: Date;
  updatedAt!: Date;
  author?: BlogRelation;
  category?: BlogRelation;
  tags?: BlogRelation[];

  constructor(data: {
    id?: string;
    title: string;
    slug: string;
    featuredImage: string;
    content?: BlogContent;
    excerpt?: string;
    viewCount?: number | null;
    status?: BlogStatus;
    categoryId: string;
    authorId?: string;
    tagIds?: string[];
    publishedAt?: Date | string | null;
    sourceUrl?: string | null;
    sourceName?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
    author?: BlogRelation;
    category?: BlogRelation;
    tags?: BlogRelation[];
  }) {
    Object.assign(this, data);
    this.title = Blog.requireText(data.title, 'title');
    this.slug = Blog.normalizeSlug(data.slug);
    this.featuredImage = Blog.requireText(data.featuredImage, 'featuredImage');
    this.content = data.content ? Blog.requireContent(data.content) : undefined;
    this.categoryId = Blog.requireText(data.categoryId, 'categoryId');
    this.authorId = data.authorId ? Blog.requireText(data.authorId, 'authorId') : undefined;
    this.tagIds = Blog.normalizeTagIds(data.tagIds);
    this.publishedAt = Blog.normalizeDate(data.publishedAt);
    this.sourceUrl = data.sourceUrl?.trim() || undefined;
    this.sourceName = data.sourceName?.trim() || undefined;
    this.excerpt = data.excerpt?.trim() || undefined;
    this.viewCount = Number.isFinite(Number(data.viewCount)) ? Number(data.viewCount) : 0;
    this.author = data.author;
    this.category = data.category;
    this.tags = data.tags;
    if (!this.status) this.status = 'DRAFT';
  }

  static normalizeSlug(slug: string): string {
    return Blog.requireText(slug, 'slug').toLowerCase().replace(/\s+/g, '-');
  }

  update(data: Partial<Pick<Blog, 'title' | 'slug' | 'featuredImage' | 'content' | 'excerpt' | 'status' | 'categoryId' | 'authorId' | 'tagIds' | 'publishedAt' | 'sourceUrl' | 'sourceName'>>): void {
    if (data.title !== undefined) this.title = Blog.requireText(data.title, 'title');
    if (data.slug !== undefined) this.slug = Blog.normalizeSlug(data.slug);
    if (data.featuredImage !== undefined) this.featuredImage = Blog.requireText(data.featuredImage, 'featuredImage');
    if (data.content !== undefined) this.content = Blog.requireContent(data.content) || '';
    if (data.excerpt !== undefined) this.excerpt = data.excerpt?.trim() || undefined;
    if (data.status !== undefined) this.status = data.status;
    if (data.categoryId !== undefined) this.categoryId = Blog.requireText(data.categoryId, 'categoryId');
    if (data.authorId !== undefined) this.authorId = Blog.requireText(data.authorId, 'authorId');
    if (data.tagIds !== undefined) this.tagIds = Blog.normalizeTagIds(data.tagIds);
    if (data.publishedAt !== undefined) this.publishedAt = Blog.normalizeDate(data.publishedAt);
    if (data.sourceUrl !== undefined) this.sourceUrl = data.sourceUrl?.trim() || undefined;
    if (data.sourceName !== undefined) this.sourceName = data.sourceName?.trim() || undefined;
  }

  private static normalizeTagIds(tagIds?: string[]): string[] {
    if (!tagIds?.length) return [];
    return [...new Set(tagIds.map((tagId) => Blog.requireText(tagId, 'tagId')))];
  }

  private static requireText(value: string, field: string): string {
    const normalized = value?.trim();
    if (!normalized) {
      throw new Error(`Blog ${field} cannot be empty`);
    }
    return normalized;
  }

  private static normalizeDate(value?: Date | string | null): Date | undefined {
    if (!value) {
      return undefined;
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new Error('Blog publishedAt must be a valid date');
    }

    return date;
  }

  private static requireContent(content: BlogContent | undefined): BlogContent {
    if (content === null || content === undefined) {
      throw new Error('Blog content cannot be empty');
    }

    return content;
  }
}
