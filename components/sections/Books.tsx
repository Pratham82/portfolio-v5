import Bookshelf from "@/components/books/Bookshelf";
import PageAnimationContainer from "@/components/PageAnimationContainer";
import PageTitle from "@/components/PageTitle";
import type { IBook } from "@/interface/books.interface";

const Books = ({ books }: { books: IBook[] }) => (
  <PageAnimationContainer>
    <PageTitle className="mb-2">Books</PageTitle>
    <p className="mb-6 text-sm text-muted-foreground">
      The books on my shelf at home.
    </p>
    {books.length ? (
      <Bookshelf books={books} />
    ) : (
      <p className="font-mono text-xs text-muted-foreground">
        Nothing here yet.
      </p>
    )}
  </PageAnimationContainer>
);

export default Books;
