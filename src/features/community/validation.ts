import { z } from 'zod';

import type { CommunityJoinMode, CommunityNoticeTag, CommunityPurpose, NewCommunityInput } from '@/data';
import { zodFieldErrors, type FieldErrors } from '@/lib/forms';

export const createCommunitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Enter a community or cooperative name')
    .max(60, 'Keep the name under 60 characters'),
  area: z
    .string()
    .trim()
    .min(2, 'Enter a town, area, or city (e.g. Ikorodu, Lagos)')
    .max(60, 'Keep the area under 60 characters'),
  purpose: z.enum(['general', 'cooperative']),
  joinMode: z.enum(['open', 'invite_only']),
  description: z
    .string()
    .trim()
    .min(5, 'Add a short note on what this group is for')
    .max(220, 'Keep the description under 220 characters'),
});

export interface CreateCommunityValues {
  name: string;
  area: string;
  purpose: Exclude<CommunityPurpose, 'official'>;
  joinMode: CommunityJoinMode;
  description: string;
}

export function validateCreateCommunity(values: CreateCommunityValues):
  | { success: true; data: NewCommunityInput }
  | { success: false; errors: FieldErrors } {
  const result = createCommunitySchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  return { success: false, errors: zodFieldErrors(result.error) };
}

export const pinNoticeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter a short headline for the notice')
    .max(90, 'Keep the headline under 90 characters'),
  body: z
    .string()
    .trim()
    .min(5, 'Enter the notice details, meeting venue, or loan steps')
    .max(400, 'Keep the notice under 400 characters'),
  tag: z.enum(['loan', 'grant', 'meeting', 'update']),
});

export interface PinNoticeValues {
  title: string;
  body: string;
  tag: CommunityNoticeTag;
}

export function validatePinNotice(values: PinNoticeValues):
  | { success: true; data: PinNoticeValues }
  | { success: false; errors: FieldErrors } {
  const result = pinNoticeSchema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  return { success: false, errors: zodFieldErrors(result.error) };
}

export function formatInviteWhatsAppMessage(input: {
  communityName: string;
  area: string;
  inviteCode: string;
  senderStudio: string;
}): string {
  return [
    `Hello! ${input.senderStudio} is inviting you to join "${input.communityName}" (${input.area}) on DIOKS FashionSuite.`,
    '',
    `Open DIOKS → More → Tailor community → Join with code:`,
    `Code: ${input.inviteCode}`,
  ].join('\n');
}
