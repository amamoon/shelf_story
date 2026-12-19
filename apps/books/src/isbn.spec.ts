import { describe, expect, it, vi } from 'vitest';
import { fromOpenLibrary, normalizeIsbn, OpenLibraryIsbnLookup } from './isbn.js';

describe('normalizeIsbn', () => {
  it('accepts valid ISBN-13 and ISBN-10, ignoring dashes and spaces', () => {
    expect(normalizeIsbn('978-0-14-032872-1')).toBe('9780140328721');
    expect(normalizeIsbn('0 14 032872 6')).toBe('0140328726');
    expect(normalizeIsbn('080442957x')).toBe('080442957X');
  });

  it('rejects bad checksums and junk', () => {
    expect(normalizeIsbn('9780140328722')).toBeNull();
    expect(normalizeIsbn('0140328729')).toBeNull();
    expect(normalizeIsbn('hello')).toBeNull();
  });
});

describe('fromOpenLibrary', () => {
  it('maps title, subtitle, authors and the medium cover', () => {
    expect(
      fromOpenLibrary('9780140328721', {
        title: 'Fantastic Mr. Fox',
        authors: [{ name: 'Roald Dahl' }, { name: 'Quentin Blake' }],
        cover: { small: 'https://c/S.jpg', medium: 'https://c/M.jpg' },
      }),
    ).toEqual({
      isbn: '9780140328721',
      title: 'Fantastic Mr. Fox',
      authors: 'Roald Dahl, Quentin Blake',
      coverUrl: 'https://c/M.jpg',
    });
    expect(fromOpenLibrary('1', { title: 'Dune', subtitle: 'Deluxe' })?.title).toBe('Dune: Deluxe');
  });

  it('returns null when nothing was found', () => {
    expect(fromOpenLibrary('1', undefined)).toBeNull();
  });
});

describe('OpenLibraryIsbnLookup', () => {
  it('reads the entry keyed by ISBN and treats {} as not found', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ 'ISBN:9780140328721': { title: 'Fantastic Mr. Fox' } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    const lookup = new OpenLibraryIsbnLookup(fetchMock as unknown as typeof fetch);

    await expect(lookup.lookup('9780140328721')).resolves.toMatchObject({ title: 'Fantastic Mr. Fox' });
    await expect(lookup.lookup('9780140328721')).resolves.toBeNull();
    expect(fetchMock.mock.calls[0][0]).toContain('bibkeys=ISBN%3A9780140328721');
  });
});
