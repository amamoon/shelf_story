import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { gql } from '../api';
import { BookCover, CoverSize } from '../components/BookList';
import { BOOK_FIELDS, type Book, type Member } from '../books';
import { daysFromToday, formatDate } from '../dates';
import { LoanStatus, STATUS_LABEL, type Loan } from '../loans';
import { useQuery } from '../useQuery';

type MyLoan = Pick<Loan, 'id' | 'status' | 'dueDate' | 'overdue'>;
type BookDetail = Book & { isMine: boolean; owner: Member; myLoan: MyLoan | null };

export function BookPage() {
  const { id = '' } = useParams();
  const { data, error, reload } = useQuery<{ book: BookDetail }>(
    `query Book($id: ID!) { book(id: $id) { ${BOOK_FIELDS} isMine owner { id name } myLoan { id status dueDate overdue } } }`,
    { id },
  );

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const { book } = data;

  return (
    <article className="book-detail">
      <BookCover book={book} size={CoverSize.Large} />
      <h1>{book.title}</h1>
      {book.authors && <p className="muted">{book.authors}</p>}
      <p>
        {book.isMine ? 'On your shelf' : <>On <Link to={`/friends/${book.owner.id}`}>{book.owner.name}</Link>'s shelf</>}
        {book.isbn && <span className="muted"> · ISBN {book.isbn}</span>}
      </p>
      {book.onLoanUntil && (
        <p className="tag tag-loan">
          {book.isMine ? 'Lent out' : 'On loan'} until {formatDate(book.onLoanUntil)}
        </p>
      )}
      {book.isMine ? (
        <>
          <p className="muted">
            Requests for your books are on the <Link to="/loans">Loans</Link> page.
          </p>
          <OwnerControls book={book} onSaved={reload} />
        </>
      ) : (
        <>
          {book.note && <p className="note">{book.note}</p>}
          {book.lendable ? <BorrowSection book={book} onChange={reload} /> : <p className="tag">Not lendable</p>}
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

function BorrowSection({ book, onChange }: { book: BookDetail; onChange: () => void }) {
  const [dueDate, setDueDate] = useState(() => daysFromToday(21));
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(query: string, variables: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      await gql(query, variables);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (book.myLoan) {
    const loan = book.myLoan;
    return (
      <section className="card">
        <h2>Your request</h2>
        <p>
          {STATUS_LABEL[loan.status]} · return by {formatDate(loan.dueDate)}
          {loan.overdue && <span className="tag tag-overdue">Overdue</span>}
        </p>
        {loan.status === LoanStatus.Requested && (
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() => run(`mutation Cancel($id: ID!) { cancelLoan(id: $id) { id } }`, { id: loan.id })}
          >
            Cancel request
          </button>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Ask to borrow</h2>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          run(`mutation Request($input: RequestLoanInput!) { requestLoan(input: $input) { id } }`, {
            input: { bookId: book.id, dueDate, message: message || null },
          });
        }}
      >
        <label>
          I'll return it by
          <input type="date" required min={daysFromToday(1)} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <label>
          Message to {book.owner.name} (optional)
          <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        {book.onLoanUntil && <p className="muted">It's out right now, but you can still ask for it next.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </section>
  );
}
