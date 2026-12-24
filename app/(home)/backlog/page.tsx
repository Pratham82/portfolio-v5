import type { Metadata } from "next";

import Backlog from "@/components/sections/Backlog";
import { getBacklog } from "@/lib/backlog";

// Keep in sync with SANITY_REVALIDATE (segment config must be a literal).
export const revalidate = 3600;

export const metadata: Metadata = { title: "Backlog" };

const BacklogPage = async () => <Backlog backlog={await getBacklog()} />;

export default BacklogPage;
