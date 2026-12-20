import type { IsbnLookupDto } from '@shelf-story/contracts';

/** Strips spaces and dashes. Returns null unless what is left is a valid ISBN-10 or ISBN-13. */
export function normalizeIsbn(input: string): string | null {
  const isbn = input.replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{9}[\dX]$/.test(isbn)) {
    const sum = [...isbn].reduce((acc, ch, i) => acc + (ch === 'X' ? 10 : Number(ch)) * (10 - i), 0);
    return sum % 11 === 0 ? isbn : null;
  }
  if (/^\d{13}$/.test(isbn)) {
    const sum = [...isbn].reduce((acc, ch, i) => acc + Number(ch) * (i % 2 === 0 ? 1 : 3), 0);
    return sum % 10 === 0 ? isbn : null;
  }
  return null;
}

export interface IsbnLookup {
  lookup(isbn: string): Promise<IsbnLookupDto | null>;
}

export const ISBN_LOOKUP = Symbol('ISBN_LOOKUP');

interface OpenLibraryBook {
  title?: string;
  subtitle?: string;
  authors?: { name: string }[];
  cover?: { small?: string; medium?: string; large?: string };
}

/** Shapes one entry of the Open Library Books API (jscmd=data) into what the add-book form needs. */
export function fromOpenLibrary(isbn: string, book: OpenLibraryBook | undefined): IsbnLookupDto | null {
  if (!book?.title) return null;
  return {
    isbn,
    title: book.subtitle ? `${book.title}: ${book.subtitle}` : book.title,
    authors: (book.authors ?? []).map((a) => a.name).join(', '),
    coverUrl: book.cover?.medium ?? book.cover?.large ?? book.cover?.small ?? null,
  };
}

/**
 * Looks books up in Open Library (free, no API key).
 * https://openlibrary.org/dev/docs/api/books
 */
export class OpenLibraryIsbnLookup implements IsbnLookup {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async lookup(isbn: string): Promise<IsbnLookupDto | null> {
    const key = `ISBN:${isbn}`;
    const url = `https://openlibrary.org/api/books?bibkeys=${encodeURIComponent(key)}&format=json&jscmd=data`;
    const response = await this.fetchImpl(url, {
      headers: { 'User-Agent': 'ShelfStory/0.1 (personal book-lending app)' },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Open Library answered ${response.status}`);
    // Unknown ISBNs come back as {}.
    const body = (await response.json()) as Record<string, OpenLibraryBook>;
    return fromOpenLibrary(isbn, body[key]);
  }
}
