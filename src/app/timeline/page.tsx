import type { Metadata } from "next";
import { Suspense } from "react";
import { Timeline } from "@/components/rewind/timeline";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { resolveHistorySource, type PageSearchParams } from "@/lib/hevy/source";

export const metadata: Metadata = {
  title: "Timeline",
};

export default function TimelinePage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  return (
    <PageFrame>
      <Suspense fallback={<PageLoading />}>
        <TimelineContent searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function TimelineContent({ searchParams }: { searchParams: PageSearchParams }) {
  return <Timeline source={await resolveHistorySource(searchParams)} />;
}
