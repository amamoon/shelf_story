import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { gql } from '../api';
import { BookCover } from '../components/BookList';
import { BOOK_FIELDS, type Book, type Member } from '../books';
import { useQuery } from '../useQuery';

type BookDetail = Book & { isMine: boolean; owner: Member };

export function BookPage() {
  const { id = '' } = useParams();
  const { data, error, reload } = useQuery<{ book: BookDetail }>(
    `query Book($id: ID!) { book(id: $id) { ${BOOK_FIELDS} isMine owner { id name } } }`,
    { id },
  );

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const { book } = data;

  return (
    <article className="book-detail">
      <BookCover book={book} size="large" />
      <h1>{book.title}</h1>
      {book.authors && <p className="muted">{book.authors}</p>}
      <p>
        {book.isMine ? 'On your shelf' : <>On <Link to={`/friends/${book.owner.id}`}>{book.owner.name}</Link>'s shelf</>}
        {book.isbn && <span className="muted"> · ISBN {book.isbn}</span>}
      </p>
      {book.isMine ? (
        <OwnerControls book={book} onSaved={reload} />
      ) : (
        <>
          {book.note && <p className="note">{book.note}</p>}
          {!book.lendable && <p className="tag">Not lendable</p>}
        </>
      )}
    </article>
  );
}

function OwnerControls({ book, onSaved }: { book: BookDetail; onSaved: () => void }) {
  const navigate = useNavigate();
  const [note, setNote] = useState(book.note ?? '');
  const [lendable, setLendable] = useState(book.lendable);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const dirty = note !== (book.note ?? '') || lendable !== book.lendable;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await gql(`mutation Update($id: ID!, $input: UpdateBookInput!) { updateBook(id: $id, input: $input) { id } }`, {
        id: book.id,
        input: { note: note || null, lendable },
      });
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await gql(`mutation Remove($id: ID!) { removeBook(id: $id) }`, { id: book.id });
      navigate('/');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="form">
      <label>
        Note
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <label className="checkbox">
        <input type="checkbox" checked={lendable} onChange={(e) => setLendable(e.target.checked)} />
        Friends can ask to borrow this
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" onClick={save} disabled={!dirty || busy}>
        Save changes
      </button>
      {confirmRemove ? (
        <div className="confirm">
          <span>Remove this book from your shelf?</span>
          <button type="button" className="danger" onClick={remove} disabled={busy}>
            Remove
          </button>
          <button type="button" className="link" onClick={() => setConfirmRemove(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <button type="button" className="link danger-text" onClick={() => setConfirmRemove(true)}>
          Remove from shelf
        </button>
      )}
    </div>
  );
}
