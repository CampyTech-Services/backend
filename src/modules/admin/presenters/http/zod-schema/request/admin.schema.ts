import { z } from 'zod';

const emailSchema = z.string().trim().email();
const passwordSchema = z.string().min(8, 'Password must be at least 8 characters');
const nonEmptyString = z.string().trim().min(1);
const optionalString = z.preprocess((value) => (typeof value === 'string' && value.trim() === '' ? undefined : value), z.string().trim().optional());
const adminRoleSchema = z.enum(['SUPER_ADMIN', 'EDITOR', 'AUTHOR', 'FINANCE_MANAGER']);
const booleanish = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  }
  return value;
}, z.boolean());

export const createAdminSchema = z.object({
  name: nonEmptyString,
  displayName: nonEmptyString,
  email: emailSchema,
  password: passwordSchema,
  shortBio: optionalString,
  role: adminRoleSchema.default('EDITOR'),
  profilePicture: optionalString,
});

export const updateAdminSchema = z
  .object({
    name: nonEmptyString.optional(),
    displayName: nonEmptyString.optional(),
    email: emailSchema.optional(),
    shortBio: optionalString,
    role: adminRoleSchema.optional(),
    profilePicture: optionalString,
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const loginAdminSchema = z.object({
  email: emailSchema,
  password: nonEmptyString,
});

export const updateAdminStatusSchema = z.object({
  isActive: booleanish,
});

export const updateAdminVerificationSchema = z.object({
  isVerified: booleanish,
});

export const changePasswordSchema = z
  .object({
    currentPassword: nonEmptyString,
    newPassword: passwordSchema,
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });
