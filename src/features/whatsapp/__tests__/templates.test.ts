import { describe, expect, it } from 'vitest';

import { DEFAULT_WHATSAPP_TEMPLATES } from '@/data';
import {
  hasUnfilledTokens,
  previewMessage,
  renderTemplate,
  templateTokens,
  unknownTokens,
  validateTemplateBody,
} from '../templates';

const BODY =
  'Hello {{customer}}! Your {{project}} is ready. See you {{date}}. — {{business}}';

describe('templateTokens', () => {
  it('lists each token once, in order', () => {
    expect(templateTokens(BODY)).toEqual(['customer', 'project', 'date', 'business']);
  });

  it('tolerates spacing and case', () => {
    expect(templateTokens('{{ Customer }} and {{CUSTOMER}} and {{project}}')).toEqual(['customer', 'project']);
  });

  it('ignores stray or unbalanced braces', () => {
    expect(templateTokens('{customer} and {{customer and {{}}')).toEqual([]);
  });
});

describe('renderTemplate', () => {
  const values = {
    customer: ' Bola ',
    project: 'Aso-ebi',
    date: '12 Dec',
    business: 'Adaeze Couture',
  };

  it('substitutes every token and trims the values', () => {
    expect(renderTemplate(BODY, values)).toBe(
      'Hello Bola! Your Aso-ebi is ready. See you 12 Dec. — Adaeze Couture',
    );
  });

  it('replaces a token that appears more than once', () => {
    expect(renderTemplate('{{customer}}, {{customer}}!', { customer: 'Bola' })).toBe('Bola, Bola!');
  });

  it('leaves a token visible when its value is missing, so nothing reads "Hello !"', () => {
    expect(renderTemplate('Hello {{customer}}!', {})).toBe('Hello {{customer}}!');
    expect(renderTemplate('Hello {{customer}}!', { customer: '   ' })).toBe('Hello {{customer}}!');
  });

  it('never deletes an unknown token', () => {
    expect(renderTemplate('Hi {{nickname}}', { customer: 'Bola' })).toBe('Hi {{nickname}}');
  });

  it('ignores unbalanced braces', () => {
    expect(renderTemplate('Total {amount} and {{project}', { project: 'Agbada' })).toBe(
      'Total {amount} and {{project}',
    );
  });
});

describe('hasUnfilledTokens', () => {
  it('is false only when every token has a value', () => {
    expect(hasUnfilledTokens('{{customer}}', { customer: 'Bola' })).toBe(false);
    expect(hasUnfilledTokens('{{customer}}', {})).toBe(true);
    expect(hasUnfilledTokens('{{nickname}}', { customer: 'Bola' })).toBe(true);
    expect(hasUnfilledTokens('No tokens here', {})).toBe(false);
  });
});

describe('unknownTokens', () => {
  it('reports typos but not the four supported tokens', () => {
    expect(unknownTokens(BODY)).toEqual([]);
    expect(unknownTokens('{{customer}} {{nickname}} {{names}}')).toEqual(['nickname', 'names']);
  });
});

describe('previewMessage', () => {
  it('renders the sample customer so the tailor sees a real sentence', () => {
    expect(previewMessage('Hello {{customer}}! Your {{project}} is ready.')).toBe(
      'Hello Bola! Your Wedding gown is ready.',
    );
  });

  it('trims a message that starts or ends with a blank line', () => {
    expect(previewMessage('\n\nHello {{customer}}  \n')).toBe('Hello Bola');
  });
});

describe('validateTemplateBody', () => {
  it('accepts every shipped default', () => {
    DEFAULT_WHATSAPP_TEMPLATES.forEach((template) => {
      expect(validateTemplateBody(template.body)).toBeUndefined();
    });
  });

  it('requires a real message', () => {
    expect(validateTemplateBody('   ')).toBe('Write the message (at least 10 characters)');
    expect(validateTemplateBody('Too short')).toBe('Write the message (at least 10 characters)');
  });

  it('caps the length', () => {
    expect(validateTemplateBody('x'.repeat(481))).toBe('Keep the message under 480 characters');
    expect(validateTemplateBody('x'.repeat(480))).toBeUndefined();
  });

  it('names the unknown token so the tailor can fix it', () => {
    const tokens = '{{customer}}, {{project}}, {{date}}, {{business}}, {{category}}, {{gender}}, {{fields}}';
    expect(validateTemplateBody('Hello {{nickname}}, your order is ready')).toBe(
      `Replace the unknown token {{nickname}} — use ${tokens}`,
    );
    expect(validateTemplateBody('Hi {{nickname}} and {{names}}, ready now')).toBe(
      `Replace the unknown tokens {{nickname}}, {{names}} — use ${tokens}`,
    );
  });

  it('allows a plain message with no tokens at all', () => {
    expect(validateTemplateBody('Thank you for your order, see you soon!')).toBeUndefined();
  });
});
