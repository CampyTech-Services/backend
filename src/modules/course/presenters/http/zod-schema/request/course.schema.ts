import { z } from 'zod';

export const courseStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
export const courseLevelSchema = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']);

const outcomesSchema = z
  .array(z.string().trim().min(2).max(220))
  .min(1)
  .max(12);

export const createCourseSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(180),
  shortDescription: z.string().trim().min(10).max(260),
  description: z.string().trim().min(20).max(5000),
  price: z.coerce.number().min(0),
  currency: z.string().trim().min(3).max(8).default('NGN'),
  level: courseLevelSchema.default('BEGINNER'),
  duration: z.string().trim().min(2).max(120),
  thumbnailUrl: z.string().trim().url().optional(),
  outcomes: outcomesSchema,
  status: courseStatusSchema.default('DRAFT'),
  publishedAt: z.coerce.date().optional(),
});

export const updateCourseSchema = createCourseSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field must be provided',
});
