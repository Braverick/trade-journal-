import { PageTransition } from "@/components/motion/PageTransition";
import { JournalWorkspace } from "@/components/JournalWorkspace";
import { db } from "@/lib/db";

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const entries = await db.journalEntry.findMany({
    orderBy: { date: "desc" },
  });

  return (
    <PageTransition>
      <JournalWorkspace key={id ?? "new"} entries={entries} selectedId={id} />
    </PageTransition>
  );
}
