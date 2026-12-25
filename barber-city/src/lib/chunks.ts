// iOS Keychain and Android Keystore entries are unreliable above about 2 KB, and a
// Supabase session is larger. Values are split across numbered keys behind a count.
export interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export function chunked(store: KeyValue, size = 1800) {
  const count = async (key: string) => Number((await store.get(`${key}.n`)) ?? 0);

  return {
    async getItem(key: string): Promise<string | null> {
      const n = await count(key);
      if (!n) return null;
      const parts = await Promise.all(Array.from({ length: n }, (_, i) => store.get(`${key}.${i}`)));
      return parts.some((p) => p === null) ? null : parts.join('');
    },
    async setItem(key: string, value: string): Promise<void> {
      const old = await count(key);
      const parts: string[] = [];
      for (let i = 0; i < value.length; i += size) parts.push(value.slice(i, i + size));
      await Promise.all(parts.map((p, i) => store.set(`${key}.${i}`, p)));
      await store.set(`${key}.n`, String(parts.length));
      for (let i = parts.length; i < old; i++) await store.remove(`${key}.${i}`);
    },
    async removeItem(key: string): Promise<void> {
      const n = await count(key);
      await store.remove(`${key}.n`);
      for (let i = 0; i < n; i++) await store.remove(`${key}.${i}`);
    },
  };
}
