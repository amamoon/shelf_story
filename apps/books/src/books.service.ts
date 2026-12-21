import { Inject, Injectable, Logger } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import type {
  BookDto,
  Caller,
  CreateBookPayload,
  IsbnLookupDto,
  RpcErrorBody,
  UpdateBookPayload,
} from '@shelf-story/contracts';
import { RpcErrorCode } from '@shelf-story/contracts';
import { BOOKS_REPOSITORY, type BookChanges, type BooksRepository } from './books.repository.js';
import type { BookRow } from './db/schema.js';
import { ISBN_LOOKUP, normalizeIsbn, type IsbnLookup } from './isbn.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TITLE = 300;
const MAX_NOTE = 1000;

function fail(code: RpcErrorCode, message: string): never {
  throw new RpcException({ code, message } satisfies RpcErrorBody);
}

export function toBookDto(row: BookRow): BookDto {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

function cleanText(value: string, field: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length > max) fail(RpcErrorCode.BadRequest, `${field} is too long.`);
  return trimmed;
}

function cleanNote(value: string | null | undefined): string | null {
  if (value == null) return null;
  return cleanText(value, 'Note', MAX_NOTE) || null;
}

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    @Inject(BOOKS_REPOSITORY) private readonly repo: BooksRepository,
    @Inject(ISBN_LOOKUP) private readonly isbnLookup: IsbnLookup,
  ) {}

  async lookupIsbn(input: string): Promise<IsbnLookupDto | null> {
    const isbn = normalizeIsbn(input);
    if (!isbn) fail(RpcErrorCode.BadRequest, 'That does not look like a valid ISBN.');
    try {
      return await this.isbnLookup.lookup(isbn);
    } catch (error) {
      // The form falls back to manual entry, so a lookup outage is not fatal.
      this.logger.warn(`ISBN lookup failed for ${isbn}: ${(error as Error).message}`);
      return null;
    }
  }

  async create(input: CreateBookPayload): Promise<BookDto> {
    const title = cleanText(input.title, 'Title', MAX_TITLE);
    if (!title) fail(RpcErrorCode.BadRequest, 'Please enter a title.');
    let isbn: string | null = null;
    if (input.isbn) {
      isbn = normalizeIsbn(input.isbn);
      if (!isbn) fail(RpcErrorCode.BadRequest, 'That does not look like a valid ISBN.');
    }
    const row = await this.repo.insert({
      groupId: input.caller.groupId,
      ownerId: input.caller.userId,
      isbn,
      title,
      authors: cleanText(input.authors ?? '', 'Authors', MAX_TITLE),
      coverUrl: input.coverUrl?.startsWith('https://') ? input.coverUrl : null,
      note: cleanNote(input.note),
      lendable: input.lendable ?? true,
    });
    return toBookDto(row);
  }

  async update({ caller, bookId, changes }: UpdateBookPayload): Promise<BookDto> {
    await this.findOwned(caller, bookId);
    const clean: BookChanges = {};
    if (changes.title !== undefined) {
      clean.title = cleanText(changes.title, 'Title', MAX_TITLE);
      if (!clean.title) fail(RpcErrorCode.BadRequest, 'Please enter a title.');
    }
    if (changes.authors !== undefined) clean.authors = cleanText(changes.authors, 'Authors', MAX_TITLE);
    if (changes.note !== undefined) clean.note = cleanNote(changes.note);
    if (changes.lendable !== undefined) clean.lendable = changes.lendable;
    return toBookDto(await this.repo.update(bookId, clean));
  }

  async remove(caller: Caller, bookId: string): Promise<boolean> {
    await this.findOwned(caller, bookId);
    await this.repo.remove(bookId);
    return true;
  }

  async listByOwner(caller: Caller, ownerId: string): Promise<BookDto[]> {
    if (!UUID.test(ownerId)) return [];
    const rows = await this.repo.listByOwner(caller.groupId, ownerId);
    return rows.map(toBookDto);
  }

  async get(caller: Caller, bookId: string): Promise<BookDto> {
    return toBookDto(await this.findInGroup(caller, bookId));
  }

  private async findInGroup(caller: Caller, bookId: string): Promise<BookRow> {
    const book = UUID.test(bookId) ? await this.repo.findById(bookId) : undefined;
    // A book in another group is reported as missing, not forbidden.
    if (!book || book.groupId !== caller.groupId) fail(RpcErrorCode.NotFound, 'Book not found.');
    return book;
  }

  private async findOwned(caller: Caller, bookId: string): Promise<BookRow> {
    const book = await this.findInGroup(caller, bookId);
    if (book.ownerId !== caller.userId) fail(RpcErrorCode.Forbidden, 'Only the owner can change this book.');
    return book;
  }
}
