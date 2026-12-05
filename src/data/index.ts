import type { Repository } from './repository';
import { mockRepository } from './mock/mockRepository';

export * from './types';
export * from './queryKeys';
export { STANDARD_TEMPLATES } from './templates';
export type { StarterTemplateKey } from './templates';
export {
  STANDARD_CATEGORIES,
  categoriesForGender,
  createStandardCategories,
  orderedCategories,
} from './categories';
export {
  DEFAULT_WHATSAPP_TEMPLATES,
  WHATSAPP_TOKENS,
  WHATSAPP_TOKEN_HELP,
  defaultWhatsAppTemplate,
} from './whatsappTemplates';
export type { WhatsAppTemplateDefault, WhatsAppToken } from './whatsappTemplates';
export { RepositoryError, repositoryErrorCopy, toRepositoryError } from './repository';
export type { ProjectFilter, Repository } from './repository';

/** Demo accounts + password are exported so the mocked login screen can offer them. */
export { DEMO_ACCOUNTS, DEMO_PASSWORD } from './mock/seed';

/**
 * Swap point: `EXPO_PUBLIC_DATA_SOURCE=supabase` in Phase 10.
 * Screens never import this directly — they use feature hooks.
 */
export const repo: Repository = mockRepository;

export const isMockData = true;

