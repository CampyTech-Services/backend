import { BlogContent } from '@mod/blog/domain';

export class UpdateBlogDto {
  title?: string;
  slug?: string;
  featuredImage?: string;
  content?: BlogContent;
  excerpt?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt?: Date;
  sourceUrl?: string;
  sourceName?: string;
  categoryId?: string;
  authorId?: string;
  tagIds?: string[];
}
