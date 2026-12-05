/**
 * WhatsApp message rendering (screen 35, reused by P8's send sheet).
 *
 * Pure string work, so the editor, the preview and the future reminder engine
 * all produce identical text. Rules:
 * - `{{ token }}` matches regardless of spacing or case;
 * - a provided value replaces the token, surrounding whitespace trimmed;
 * - a token with no value is **left visible** rather than blanked, so a missing
 *   first name never turns into "Hello !";
 * - unknown tokens are left alone and reported, so typos can be fixed in the
 *   editor instead of being silently deleted.
 */
import { WHATSAPP_TOKENS, type WhatsAppToken } from '@/data';

export type TemplateValues = Partial<Record<WhatsAppToken, string>>;

const TOKEN_PATTERN = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;
const MAX_BODY = 480;
const MIN_BODY = 10;

function isKnownToken(name: string): name is WhatsAppToken {
  return (WHATSAPP_TOKENS as ReadonlyArray<string>).includes(name);
}

/** Unique token names in order of appearance, lower-cased. */
export function templateTokens(body: string): string[] {
  const matches = body.match(TOKEN_PATTERN) ?? [];
  return [
    ...new Set(
      matches.map((match) => match.replace(/[{}\s]/g, '').toLowerCase()).filter((name) => name.length > 0),
    ),
  ];
}

export function unknownTokens(body: string): string[] {
  return templateTokens(body).filter((name) => !isKnownToken(name));
}

export function hasUnfilledTokens(body: string, values: TemplateValues): boolean {
  return templateTokens(body).some((name) => {
    if (!isKnownToken(name)) return true;
    const value = values[name];
    return !value || !value.trim();
  });
}

export function renderTemplate(body: string, values: TemplateValues): string {
  return body.replace(TOKEN_PATTERN, (match, rawName: string) => {
    const name = rawName.toLowerCase();
    if (!isKnownToken(name)) return match;
    const value = values[name];
    return value && value.trim() ? value.trim() : match;
  });
}

/** Demo values for the editor preview — a real customer replaces them at send time. */
export const SAMPLE_TEMPLATE_VALUES: TemplateValues = {
  customer: 'Bola',
  project: 'Wedding gown',
  date: '12 Dec',
  business: 'Adaeze Couture',
  category: 'Gown / dress',
  gender: 'women',
  fields: 'Bust 38 · Waist 32½ · Hip 41',
};

export function previewMessage(body: string, values: TemplateValues = SAMPLE_TEMPLATE_VALUES): string {
  return renderTemplate(body, values).trim();
}

/** `undefined` when the body is usable; otherwise the inline error to show. */
export function validateTemplateBody(body: string): string | undefined {
  const trimmed = body.trim();
  if (trimmed.length < MIN_BODY) return `Write the message (at least ${MIN_BODY} characters)`;
  if (trimmed.length > MAX_BODY) return `Keep the message under ${MAX_BODY} characters`;

  const unknown = unknownTokens(trimmed);
  if (unknown.length > 0) {
    return `Replace the unknown token${unknown.length === 1 ? '' : 's'} ${unknown
      .map((token) => `{{${token}}}`)
      .join(', ')} — use ${WHATSAPP_TOKENS.map((token) => `{{${token}}}`).join(', ')}`;
  }
  return undefined;
}
