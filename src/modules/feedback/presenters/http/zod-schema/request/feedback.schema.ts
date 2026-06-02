import { z } from 'zod';

export const feedbackStatusSchema = z.enum(['NEW', 'UNDER_REVIEW', 'PLANNED', 'IN_PROGRESS', 'SHIPPED', 'DECLINED']);
export const feedbackPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const optionalText = (max: number) =>
  z.preprocess((value) => (typeof value === 'string' && value.trim() === '' ? undefined : value), z.string().trim().max(max).optional());
const optionalEmail = z.preprocess((value) => (typeof value === 'string' && value.trim() === '' ? undefined : value), z.string().trim().email().max(180).optional());

export const createFeedbackSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: optionalEmail,
  title: z.string().trim().min(4).max(160),
  message: z.string().trim().min(3).max(3000),
  useCase: optionalText(2000),
  category: optionalText(120),
});

export const updateFeedbackSchema = z
  .object({
    status: feedbackStatusSchema.optional(),
    priority: feedbackPrioritySchema.optional(),
    adminNotes: optionalText(3000),
    category: optionalText(120),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
