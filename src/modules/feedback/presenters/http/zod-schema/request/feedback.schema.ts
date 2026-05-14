import { z } from 'zod';

export const feedbackStatusSchema = z.enum(['NEW', 'UNDER_REVIEW', 'PLANNED', 'IN_PROGRESS', 'SHIPPED', 'DECLINED']);
export const feedbackPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export const createFeedbackSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180).optional(),
  title: z.string().trim().min(4).max(160),
  message: z.string().trim().min(10).max(3000),
  useCase: z.string().trim().max(2000).optional(),
  category: z.string().trim().max(120).optional(),
});

export const updateFeedbackSchema = z
  .object({
    status: feedbackStatusSchema.optional(),
    priority: feedbackPrioritySchema.optional(),
    adminNotes: z.string().trim().max(3000).optional(),
    category: z.string().trim().max(120).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
