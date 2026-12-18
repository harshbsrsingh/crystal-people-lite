import { z } from 'zod';

export const reviewMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Review month must use YYYY-MM format.');

export const scoreSchema = z
  .number()
  .int('Score must be a whole number.')
  .min(1, 'Score must be at least 1.')
  .max(5, 'Score must be at most 5.');

export const reviewSubmissionSchema = z.object({
  employee_id: z.string().min(1, 'Employee is required.'),
  review_month: reviewMonthSchema,
  output_quality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  comment: z
    .string()
    .trim()
    .min(3, 'Please write a short feedback comment (at least 3 characters).')
    .max(1500, 'Comment must be 1,500 characters or fewer.'),
  ai_coaching_used: z.boolean().optional().default(false),
});

export const coachRequestSchema = z.object({
  employee_id: z.string().min(1),
  review_month: reviewMonthSchema,
  output_quality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  draft_comment: z.string().max(1500).default(''),
});

export const teamPulseRequestSchema = z.object({
  review_month: reviewMonthSchema,
});

export const employeeBriefRequestSchema = z.object({
  employee_id: z.string().optional(),
});

export const loginSchema = z.object({
  userId: z.string().min(1).optional(),
  email: z.string().email().optional(),
  passcode: z.string().optional(),
});
