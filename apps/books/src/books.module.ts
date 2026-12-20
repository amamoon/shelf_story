import { Module } from '@nestjs/common';
import { BOOKS_REPOSITORY, DrizzleBooksRepository } from './books.repository.js';
import { BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';
import { DATABASE, type BooksDatabase } from './db/database.js';
import { ISBN_LOOKUP, OpenLibraryIsbnLookup } from './isbn.js';

export class BooksModule {
  static register(db: BooksDatabase) {
    @Module({
      controllers: [BooksController],
      providers: [
        BooksService,
        { provide: DATABASE, useValue: db },
        { provide: BOOKS_REPOSITORY, useClass: DrizzleBooksRepository },
        { provide: ISBN_LOOKUP, useValue: new OpenLibraryIsbnLookup() },
      ],
    })
    class ConfiguredBooksModule {}
    return ConfiguredBooksModule;
  }
}
