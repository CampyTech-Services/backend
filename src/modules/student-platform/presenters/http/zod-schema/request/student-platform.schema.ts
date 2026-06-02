import { z } from 'zod';

const optionalText = (max = 160) => z.string().trim().max(max).optional().default('');
const booleanish = z.preprocess((value) => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  }

  return value;
}, z.boolean());

export const updateStudentPlatformSchema = z.object({
  isEnabled: booleanish.optional(),
  launchNotes: z.string().trim().max(2000).optional(),
  features: z.record(booleanish).optional(),
});

export const opportunityMatchSchema = z.object({
  school: optionalText(),
  course: optionalText(),
  year: optionalText(40),
  interests: optionalText(500),
  skills: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
});

export const admissionScoreSchema = z.object({
  jambScore: z.coerce.number().min(0).max(400).default(0),
  olevelCredits: z.coerce.number().min(0).max(9).default(0),
  targetFit: z.coerce.number().min(0).max(1).default(0.6),
  targetSchool: optionalText(),
  targetCourse: optionalText(),
});
