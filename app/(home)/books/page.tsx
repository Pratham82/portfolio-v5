import type { Metadata } from "next";

import Books from "@/components/sections/Books";
import { getBooks } from "@/lib/books";

// Keep in sync with SANITY_REVALIDATE (segment config must be a literal).
export const revalidate = 3600;

export const metadata: Metadata = { title: "Books" };

const BooksPage = async () => <Books books={await getBooks()} />;

export default BooksPage;
