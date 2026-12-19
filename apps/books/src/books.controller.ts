import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  BooksPatterns,
  type CreateBookPayload,
  type GetBookPayload,
  type ListBooksByOwnerPayload,
  type LookupIsbnPayload,
  type RemoveBookPayload,
  type UpdateBookPayload,
} from '@shelf-story/contracts';
import { BooksService } from './books.service.js';

@Controller()
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @MessagePattern(BooksPatterns.lookupIsbn)
  lookupIsbn(@Payload() payload: LookupIsbnPayload) {
    return this.books.lookupIsbn(payload.isbn);
  }

  @MessagePattern(BooksPatterns.create)
  create(@Payload() payload: CreateBookPayload) {
    return this.books.create(payload);
  }

  @MessagePattern(BooksPatterns.update)
  update(@Payload() payload: UpdateBookPayload) {
    return this.books.update(payload);
  }

  @MessagePattern(BooksPatterns.remove)
  remove(@Payload() payload: RemoveBookPayload) {
    return this.books.remove(payload.caller, payload.bookId);
  }

  @MessagePattern(BooksPatterns.listByOwner)
  listByOwner(@Payload() payload: ListBooksByOwnerPayload) {
    return this.books.listByOwner(payload.caller, payload.ownerId);
  }

  @MessagePattern(BooksPatterns.get)
  get(@Payload() payload: GetBookPayload) {
    return this.books.get(payload.caller, payload.bookId);
  }
}
