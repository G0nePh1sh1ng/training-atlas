import type { Metadata } from "next";
import { Suspense } from "react";
import { Story } from "@/components/rewind/story";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { resolveHistorySource, type PageSearchParams } from "@/lib/hevy/source";

export const metadata: Metadata = {
  title: "Your year",
};

export default function RewindPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  return (
    <PageFrame>
      <Suspense fallback={<PageLoading />}>
        <RewindContent searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function RewindContent({ searchParams }: { searchParams: PageSearchParams }) {
  return <Story source={await resolveHistorySource(searchParams)} />;
}
