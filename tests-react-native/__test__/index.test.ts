import { useStorageItem } from '@krutoo/utils/react';
import { act, renderHook } from '@testing-library/react-native';

export class MemoryStorage implements Storage {
  protected entries: Map<string, string>;

  constructor() {
    this.entries = new Map();
  }

  get length(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }

  getItem(key: string): string | null {
    return this.entries.get(String(key)) ?? null;
  }

  key(index: number): string | null {
    if (index < 0 || index >= this.entries.size) {
      return null;
    }

    return Array.from(this.entries.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.entries.delete(String(key));
  }

  setItem(key: string, value: string): void {
    this.entries.set(String(key), String(value));
  }
}

test('useStorageItem', async () => {
  const storage = new MemoryStorage();

  const { result } = await renderHook(() =>
    useStorageItem('test-key', {
      storage,
    }),
  );

  expect(result.current[0]).toBe(null);

  await act(() => {
    result.current[1]('foobar');
  });

  expect(result.current[0]).toBe('foobar');
  expect(storage.getItem('test-key')).toBe('foobar');
});
