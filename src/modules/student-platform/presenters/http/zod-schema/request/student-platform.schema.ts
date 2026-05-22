import { z } from 'zod';

const optionalText = (max = 160) => z.string().trim().max(max).optional().default('');

export const updateStudentPlatformSchema = z.object({
  isEnabled: z.boolean(),
  launchNotes: z.string().trim().max(2000).optional(),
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
