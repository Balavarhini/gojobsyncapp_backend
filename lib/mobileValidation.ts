import { z } from 'zod';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/passwordRules';

/** Strips script tags and null bytes from plain-text inputs so stored strings are safe text. */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/\0/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim();
}

export const mobileLoginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').max(254, 'Email is too long.'),
  password: z.string().min(1, 'Password is required.').max(PASSWORD_MAX_LENGTH, 'Password is too long.'),
});

export const mobileRegisterSchema = z.object({
  name: z
    .string()
    .transform(sanitizePlainText)
    .refine((v) => v.length >= 2 && v.length <= 120, 'Name must be between 2 and 120 characters.'),
  email: z.string().trim().email('Please enter a valid email address.').max(254, 'Email is too long.'),
  phone: z
    .string()
    .trim()
    .refine((v) => /^[+\d][\d\s()-]{6,20}$/.test(v), 'Please enter a valid phone number.'),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Password must be ${PASSWORD_MAX_LENGTH} characters or less.`)
    .refine((v) => /[A-Za-z]/.test(v), 'Password must contain at least 1 letter.')
    .refine((v) => /[0-9]/.test(v), 'Password must contain at least 1 number.'),
});

export const mobileChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(PASSWORD_MAX_LENGTH),
  newPassword: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Password must be ${PASSWORD_MAX_LENGTH} characters or less.`)
    .refine((v) => /[A-Za-z]/.test(v), 'Password must contain at least 1 letter.')
    .refine((v) => /[0-9]/.test(v), 'Password must contain at least 1 number.'),
});

export const mobileApplicationSchema = z.object({
  requirementId: z.string().trim().min(1, 'requirementId is required.').max(100),
  coverNote: z
    .string()
    .max(2000, 'Cover note must be 2,000 characters or less.')
    .transform(sanitizePlainText)
    .optional(),
});

export const mobileMessageSchema = z.object({
  message: z
    .string()
    .transform(sanitizePlainText)
    .refine((v) => v.length >= 1, 'Message cannot be empty.')
    .refine((v) => v.length <= 2000, 'Message must be 2,000 characters or less.'),
});

export const mobileSavedJobSchema = z.object({
  requirementId: z.string().trim().min(1, 'requirementId is required.').max(100),
});

export const mobileProfileUpdateSchema = z
  .object({
    name: z.string().max(120, 'Name must be 120 characters or less.').transform(sanitizePlainText).optional(),
    phone: z
      .string()
      .trim()
      .max(25, 'Phone number is too long.')
      .refine((v) => !v || /^[+\d][\d\s()-]{6,20}$/.test(v), 'Please enter a valid phone number.')
      .optional()
      .nullable(),
    headline: z.string().max(200, 'Headline must be 200 characters or less.').transform(sanitizePlainText).optional().nullable(),
    summary: z.string().max(4000, 'Summary must be 4,000 characters or less.').transform(sanitizePlainText).optional().nullable(),
    location: z.string().max(200).transform(sanitizePlainText).optional().nullable(),
    country: z.string().max(100).transform(sanitizePlainText).optional().nullable(),
    state: z.string().max(100).transform(sanitizePlainText).optional().nullable(),
    city: z.string().max(100).transform(sanitizePlainText).optional().nullable(),
    locality: z.string().max(150).transform(sanitizePlainText).optional().nullable(),
    fullAddress: z.string().max(500).transform(sanitizePlainText).optional().nullable(),
    postalCode: z.string().max(20).transform(sanitizePlainText).optional().nullable(),
    currentCompany: z.string().max(150).transform(sanitizePlainText).optional().nullable(),
    currentRole: z.string().max(150).transform(sanitizePlainText).optional().nullable(),
    preferredRoles: z.string().max(500).transform(sanitizePlainText).optional().nullable(),
    preferredIndustries: z.string().max(500).transform(sanitizePlainText).optional().nullable(),
    linkedinUrl: z.string().max(500).trim().optional().nullable(),
    githubUrl: z.string().max(500).trim().optional().nullable(),
    portfolioUrl: z.string().max(500).trim().optional().nullable(),
    skills: z.union([z.string().max(4000), z.array(z.string().max(80)).max(100)]).optional().nullable(),
    experience: z.string().max(100).transform(sanitizePlainText).optional().nullable(),
    education: z.string().max(500).transform(sanitizePlainText).optional().nullable(),
    languages: z.union([z.string().max(500), z.array(z.string().max(50)).max(20)]).optional().nullable(),
    gender: z.string().max(40).transform(sanitizePlainText).optional().nullable(),
    dob: z.string().max(40).trim().optional().nullable(),
    expectedSalary: z.union([z.string().max(40), z.number()]).optional().nullable(),
    currentSalary: z.union([z.string().max(40), z.number()]).optional().nullable(),
    currentSalaryCurrency: z.string().max(10).trim().optional().nullable(),
    currentSalaryPeriod: z.string().max(20).trim().optional().nullable(),
    expectedSalaryCurrency: z.string().max(10).trim().optional().nullable(),
    expectedSalaryPeriod: z.string().max(20).trim().optional().nullable(),
    noticePeriod: z.string().max(60).transform(sanitizePlainText).optional().nullable(),
    preferredLocations: z.union([z.string().max(1000), z.array(z.string().max(100)).max(30)]).optional().nullable(),
    preferredDepartments: z.union([z.string().max(1000), z.array(z.string().max(100)).max(30)]).optional().nullable(),
    preferredWorkMode: z.string().max(40).transform(sanitizePlainText).optional().nullable(),
    employmentType: z.string().max(40).transform(sanitizePlainText).optional().nullable(),
    willingToRelocate: z.boolean().optional().nullable(),
    profileVisible: z.boolean().optional().nullable(),
    skillItems: z.array(z.any()).max(100).optional(),
    educations: z.array(z.any()).max(30).optional(),
    experiences: z.array(z.any()).max(30).optional(),
  })
  .strict();

export function firstZodError(err: z.ZodError): string {
  return err.issues[0]?.message || 'Invalid input.';
}

