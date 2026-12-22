import type { Metadata } from "next";
import { Suspense } from "react";
import { CardStudio } from "@/components/rewind/card-studio";
import { PageFrame, PageLoading } from "@/components/site-layout";
import { resolveHistorySource, type PageSearchParams } from "@/lib/hevy/source";

export const metadata: Metadata = {
  title: "Cards",
};

export default function CardsPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  return (
    <PageFrame>
      <Suspense fallback={<PageLoading />}>
        <CardsContent searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function CardsContent({ searchParams }: { searchParams: PageSearchParams }) {
  return <CardStudio source={await resolveHistorySource(searchParams)} />;
}
