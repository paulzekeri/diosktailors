const memoryStore = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null;
}

export const storage = {
  async getItem(key: string): Promise<string | null> {
    const ls = getWebStorage();
    if (ls) {
      try {
        return ls.getItem(key);
      } catch {
        return memoryStore.get(key) ?? null;
      }
    }
    return memoryStore.get(key) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    const ls = getWebStorage();
    if (ls) {
      try {
        ls.setItem(key, value);
        return;
      } catch {
        // Fallback to memory
      }
    }
    memoryStore.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    const ls = getWebStorage();
    if (ls) {
      try {
        ls.removeItem(key);
      } catch {
        // Ignore
      }
    }
    memoryStore.delete(key);
  },

  async multiRemove(keys: string[]): Promise<void> {
    for (const key of keys) {
      await storage.removeItem(key);
    }
  },
};
