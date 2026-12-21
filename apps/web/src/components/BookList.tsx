import { Link } from 'react-router';
import type { Book } from '../books';
import { formatDate } from '../dates';

export enum CoverSize {
  Small = 'small',
  Large = 'large',
}

export function BookCover({ book, size = CoverSize.Small }: { book: Pick<Book, 'coverUrl' | 'title'>; size?: CoverSize }) {
  return book.coverUrl ? (
    <img className={`cover cover-${size}`} src={book.coverUrl} alt="" loading="lazy" />
  ) : (
    <div className={`cover cover-${size} cover-blank`} aria-hidden="true">
      {book.title.slice(0, 1)}
    </div>
  );
}

export function BookList({ books, empty }: { books: Book[]; empty: string }) {
  if (books.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="book-list">
      {books.map((book) => (
        <li key={book.id}>
          <Link to={`/books/${book.id}`} className="book-row">
            <BookCover book={book} />
            <span>
              <strong>{book.title}</strong>
              {book.authors && <span className="muted">{book.authors}</span>}
              {book.onLoanUntil && <span className="tag tag-loan">On loan until {formatDate(book.onLoanUntil)}</span>}
              {!book.lendable && <span className="tag">Not lendable</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
