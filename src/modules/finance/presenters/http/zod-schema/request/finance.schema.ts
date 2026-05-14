import { z } from 'zod';

export const financeEntryTypeSchema = z.enum(['INCOME', 'EXPENSE']);
export const financeEntryStatusSchema = z.enum(['PENDING', 'CONFIRMED', 'CANCELLED']);
export const financeEntryGroupSchema = z.enum([
  'REVENUE',
  'SAVINGS',
  'LOANS',
  'PARTNERSHIP_DEALS',
  'STOCKS',
  'REAL_ESTATE',
  'DIVIDENDS',
  'OPERATIONS',
  'TAX',
  'PAYROLL',
  'OTHER',
]);

export const createFinanceEntrySchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().optional(),
  type: financeEntryTypeSchema,
  group: financeEntryGroupSchema.default('REVENUE'),
  amount: z.coerce.number().positive(),
  category: z.string().trim().max(120).optional(),
  startupName: z.string().trim().max(120).optional(),
  counterparty: z.string().trim().max(160).optional(),
  reference: z.string().trim().max(120).optional(),
  receiptUrl: z.string().trim().url().optional(),
  receiptFileName: z.string().trim().max(180).optional(),
  status: financeEntryStatusSchema.default('CONFIRMED'),
  occurredAt: z.coerce.date().optional(),
});

export const updateFinanceEntrySchema = createFinanceEntrySchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field must be provided',
});
