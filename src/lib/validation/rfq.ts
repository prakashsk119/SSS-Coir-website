import { z } from 'zod';

export const INCOTERMS_OPTIONS = [
  'FOB',
  'CIF',
  'CFR',
  'EXW',
  'To Discuss',
] as const;

export const UNIT_OPTIONS = [
  'MT (Metric Tons)',
  '20ft Container',
  '40ft HC Container',
  'Pallets',
  'Blocks / Units',
  'Bales',
  'Rolls',
] as const;

export const attachmentSchema = z.object({
  name: z.string().min(1).max(200),
  path: z.string().min(1).max(500),
  size: z.number().int().positive().max(10 * 1024 * 1024),
  type: z.string().min(1).max(120),
});

export const rfqSchema = z.object({
  companyName: z.string().trim().min(2, 'Please enter your company name').max(140),
  contactName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid business email').max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  country: z.string().trim().min(2, 'Please enter your destination country').max(100),
  destinationPort: z.string().trim().max(120).optional().or(z.literal('')),
  productsOfInterest: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one product category or item'),
  quantity: z.string().trim().max(60).optional().or(z.literal('')),
  unit: z.string().trim().max(50).optional().or(z.literal('')),
  incoterms: z.string().trim().max(30).optional().or(z.literal('')),
  packagingPreference: z.string().trim().max(160).optional().or(z.literal('')),
  specificationNotes: z.string().trim().max(800).optional().or(z.literal('')),
  sampleRequested: z.boolean().default(false),
  message: z.string().trim().max(3000).optional().or(z.literal('')),
  attachments: z.array(attachmentSchema).max(5).optional().default([]),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm privacy consent to submit your enquiry.' }),
  }),
  locale: z.string().trim().max(10).default('en'),
  sourcePage: z.string().trim().max(120).optional().or(z.literal('')),
  idempotencyKey: z.string().trim().max(120).optional(),
  turnstileToken: z.string().optional(),
  website: z.string().max(0).optional(), // honeypot
});

export const distributorSchema = z.object({
  companyName: z.string().trim().min(2, 'Please enter your company name').max(140),
  contactName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid business email').max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  country: z.string().trim().min(2, 'Please enter your country').max(100),
  destinationPort: z.string().trim().max(120).optional().or(z.literal('')),
  regionTerritory: z.string().trim().max(160).optional().or(z.literal('')),
  businessType: z.string().trim().max(120).optional().or(z.literal('')),
  annualVolumeEstimate: z.string().trim().max(120).optional().or(z.literal('')),
  productsOfInterest: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one product line of interest'),
  packagingPreference: z.string().trim().max(160).optional().or(z.literal('')),
  specificationNotes: z.string().trim().max(800).optional().or(z.literal('')),
  message: z.string().trim().max(3000).optional().or(z.literal('')),
  documents: z.array(attachmentSchema).max(5).optional().default([]),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm privacy consent to submit your registration.' }),
  }),
  locale: z.string().trim().max(10).default('en'),
  idempotencyKey: z.string().trim().max(120).optional(),
  turnstileToken: z.string().optional(),
  website: z.string().max(0).optional(), // honeypot
});

export type RfqInput = z.infer<typeof rfqSchema>;
export type DistributorInput = z.infer<typeof distributorSchema>;
