import { useParams } from 'react-router';
import { BookList } from '../components/BookList';
import { BOOK_FIELDS, type Book, type Member } from '../books';
import { useQuery } from '../useQuery';

export function MemberShelfPage() {
  const { id = '' } = useParams();
  const { data, error } = useQuery<{ members: Member[]; shelf: Book[] }>(
    `query MemberShelf($id: ID!) { members { id name } shelf(ownerId: $id) { ${BOOK_FIELDS} } }`,
    { id },
  );
  const member = data?.members.find((m) => m.id === id);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  if (!member) return <p>That person is not in your group.</p>;
  return (
    <>
      <h1>{member.name}'s shelf</h1>
      <BookList books={data.shelf} empty={`${member.name} hasn't added any books yet.`} />
    </>
  );
}
