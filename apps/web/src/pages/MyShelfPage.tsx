import { Link } from 'react-router';
import { BookList } from '../components/BookList';
import { BOOK_FIELDS, type Book } from '../books';
import { useQuery } from '../useQuery';

export function MyShelfPage() {
  const { data, error } = useQuery<{ myShelf: Book[] }>(`query MyShelf { myShelf { ${BOOK_FIELDS} } }`);
  return (
    <>
      <div className="page-head">
        <h1>My shelf</h1>
        <Link className="button" to="/books/new">
          Add a book
        </Link>
      </div>
      {error && <p className="error">{error}</p>}
      {data ? <BookList books={data.myShelf} empty="Your shelf is empty. Add your first book." /> : !error && <p>Loading…</p>}
    </>
  );
}
