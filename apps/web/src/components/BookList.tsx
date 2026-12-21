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
              <LoanTag book={book} />
              {!book.lendable && !book.borrowed && <span className="tag">Not lendable</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LoanTag({ book }: { book: Book }) {
  if (!book.onLoanUntil) return null;
  const due = formatDate(book.onLoanUntil);
  if (book.borrowed) {
    return (
      <span className="tag tag-borrowed">
        Borrowed from {book.owner.name} · due {due}
      </span>
    );
  }
  return <span className="tag tag-loan">{book.borrower ? `Lent to ${book.borrower.name}` : 'On loan'} until {due}</span>;
}
