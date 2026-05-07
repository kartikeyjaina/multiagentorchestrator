import { AppShell } from "../../../components/shell/app-shell";
import { ResearchClient } from "../../../components/research/research-client";

export default async function ResearchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AppShell>
      <ResearchClient id={id} />
    </AppShell>
  );
}
