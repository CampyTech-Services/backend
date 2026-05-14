import { z } from 'zod';

export const campusInfoImportSchema = z.object({
  limit: z.coerce.number().int().min(1).max(30).default(10),
  sourceKey: z.enum(['CAMPUSINFO', 'SCHOLARSHIP_REGION', 'OPPORTUNITIES_FOR_AFRICANS', 'TECHCABAL', 'CUSTOM']).default('SCHOLARSHIP_REGION'),
  sourceUrl: z.string().trim().url().optional(),
  categoryId: z.string().uuid('Must be a valid UUID').optional(),
});
