import { afterEach, describe, expect, it } from 'vitest';

import { applyDocumentTheme, getStoredTheme, resolveThemeMode, THEME_STORAGE_KEY } from '@/theme';

const originalWindow = globalThis.window;
const originalDocument = globalThis.document;

function stubDom() {
  const storage = new Map<string, string>();
  const classListSet = new Set<string>();
  const metaAttrs = new Map<string, string>([['content', '#F8F7F2']]);
  const dataset: Record<string, string> = {};

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, val: string) => void storage.set(key, val),
      },
    },
  });

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      documentElement: {
        dataset,
        classList: {
          toggle: (name: string, force?: boolean) => {
            if (force === undefined) {
              if (classListSet.has(name)) classListSet.delete(name);
              else classListSet.add(name);
            } else if (force) {
              classListSet.add(name);
            } else {
              classListSet.delete(name);
            }
          },
          contains: (name: string) => classListSet.has(name),
        },
      },
      querySelector: (selector: string) =>
        selector === 'meta[name="theme-color"]'
          ? { setAttribute: (k: string, v: string) => metaAttrs.set(k, v) }
          : null,
    },
  });

  return { storage, classListSet, metaAttrs, dataset };
}

afterEach(() => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument });
});

describe('themeStore', () => {
  it('resolves unknown values safely to light mode', () => {
    expect(resolveThemeMode('dark')).toBe('dark');
    expect(resolveThemeMode('light')).toBe('light');
    expect(resolveThemeMode(undefined)).toBe('light');
    expect(resolveThemeMode('sepia')).toBe('light');
  });

  it('applies dark class, dataset, theme-color meta, and persists to localStorage', () => {
    const dom = stubDom();
    expect(getStoredTheme()).toBe('light');

    applyDocumentTheme('dark');
    expect(dom.classListSet.has('dark')).toBe(true);
    expect(dom.dataset.theme).toBe('dark');
    expect(dom.metaAttrs.get('content')).toBe('#0E212B');
    expect(dom.storage.get(THEME_STORAGE_KEY)).toBe('dark');
    expect(getStoredTheme()).toBe('dark');

    applyDocumentTheme('light');
    expect(dom.classListSet.has('dark')).toBe(false);
    expect(dom.dataset.theme).toBe('light');
    expect(dom.metaAttrs.get('content')).toBe('#F8F7F2');
    expect(dom.storage.get(THEME_STORAGE_KEY)).toBe('light');
  });
});
