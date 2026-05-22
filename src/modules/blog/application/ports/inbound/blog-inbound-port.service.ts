import { Blog } from '@mod/blog/domain';
import { CreateBlogDto, UpdateBlogDto } from '../../dto';
import { PaginationResult } from '@/common/types/pagination.type';
import { BlogSearchParams, BlogViewResult } from '../outbound';

/**
 * Inbound port for blog use cases.
 *
 * This abstract class defines the contract that controllers or other adapters
 * invoke to execute operations in the blog application layer.
 */
export abstract class BlogInboundPortService {
  /**
   * Create a blog record.
   * @param createBlogDto Payload for creating a blog
   * @returns created Blog entity
   */
  abstract create(createBlogDto: CreateBlogDto): Promise<Blog>;

  /**
   * Fetch blog by id.
   * @param id Blog identifier
   * @returns Blog or null when not found
   */
  abstract findById(id: string): Promise<Blog | null>;

  /**
   * List all blogs.
   * @returns Array of Blog entities
   */
  abstract findAll(page?: number, limit?: number): Promise<PaginationResult<Blog>>;

  /**
   * Mapping all blog for SEO.
   * @returns All blog result for SEO mapping
   */
  abstract mapSEO(): Promise<{ items: Blog[] }>;

  /**
   * List published blogs for public consumption.
   * @param page Page number starting from 1
   * @param limit Items per page
   * @returns Pagination result containing only published blogs
   */
  abstract findPublished(page?: number, limit?: number): Promise<PaginationResult<Blog>>;

  /**
   * Search published blogs for public consumption.
   * @param params Query, category, and pagination filters
   */
  abstract searchPublished(params: BlogSearchParams): Promise<PaginationResult<Blog>>;

  /**
   * Record an anonymous public view for a published blog.
   * @param slug Blog slug
   * @param visitorKey Hashed visitor fingerprint
   * @param dayKey UTC day key used for deduplication
   */
  abstract recordView(slug: string, visitorKey: string, dayKey: string): Promise<BlogViewResult>;

  /**
   * Fetch blog by slug.
   * @param slug Blog slug
   * @returns Blog or null when not found
   */
  abstract findBySlug(slug: string): Promise<Blog | null>;

  /**
   * Fetch a published blog by slug for public consumption.
   * @param slug Blog slug
   * @returns published Blog or null when not found
   */
  abstract findPublishedBySlug(slug: string): Promise<Blog | null>;

  /**
   * List blogs in a category.
   * @param categoryId Category identifier
   * @returns Array of Blog entities
   */
  abstract findByCategoryId(categoryId: string): Promise<Blog[]>;

  /**
   * List published blogs in a category for public consumption.
   * @param categoryId Category identifier
   * @returns Array of published Blog entities
   */
  abstract findPublishedByCategoryId(categoryId: string): Promise<Blog[]>;

  /**
   * Update a blog record.
   * @param id Blog identifier
   * @param updateBlogDto Partial blog fields to update
   * @returns updated Blog entity
   */
  abstract update(id: string, updateBlogDto: UpdateBlogDto): Promise<Blog>;

  /**
   * Delete a blog.
   * @param id Blog identifier
   * @returns true if deletion succeeded
   */
  abstract delete(id: string): Promise<boolean>;
}
