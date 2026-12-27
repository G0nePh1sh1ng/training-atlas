import Link from "next/link";
import { PageFrame } from "@/components/site-layout";

export default function Home() {
  return (
    <PageFrame>
      <main className="page-width">
        <section className="hero">
          <div>
            <p className="eyebrow">Data visualization</p>
            <h1>Training Atlas</h1>
            <p className="hero-copy">An explorable analyst view of training history, with muscle heatmaps, identity bands, e1RM trends, plateau markers, and filters. This is a Hevy Labs concept preview; product features are not implemented yet.</p>
            <div className="action-row">
              <Link className="button" href="/dashboard">Open concept <span aria-hidden="true">-&gt;</span></Link>
            </div>
          </div>
        </section>
      </main>
    </PageFrame>
  );
}

