import { Suspense } from "react";
import { AtlasGate } from "@/components/atlas/atlas-gate";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { resolveHistorySource, type PageSearchParams } from "@/lib/hevy/source";

export default function HomePage({ searchParams }: { searchParams: PageSearchParams }) {
  return (
    <PageFrame>
      <Suspense fallback={<PageLoading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageSearchParams }) {
  return <AtlasGate source={await resolveHistorySource(searchParams)} />;
}
