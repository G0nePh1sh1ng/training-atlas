import Link from "next/link";
import { PageFrame } from "@/components/site-layout";

const bars = [38, 55, 42, 78, 60, 92, 68];
const days = ["M", "T", "W", "T", "F", "S", "S"];

export default function Home() {
  return (
    <PageFrame>
      <main className="page-width">
        <section className="hero">
          <div>
            <p className="eyebrow">Your training year, replayed</p>
            <h1>
              Every rep has a story. <span>See the whole year.</span>
            </h1>
            <p className="hero-copy">
              Rewind is a cinematic year-in-review concept for your Hevy training
              history, bringing a PR timeline and shareable recap cards into one
              memorable story. This preview uses fictional data; product features are
              not implemented yet.
            </p>
            <div className="action-row">
              <Link className="button" href="/dashboard">
                Open dashboard <span aria-hidden="true">-&gt;</span>
              </Link>
              <Link className="button button-secondary" href="/connect">
                Connect Hevy
              </Link>
            </div>
            <p
              className="muted-copy"
              style={{ marginTop: "1rem", fontSize: "0.75rem" }}
            >
              Fictional demo data only. No account is needed to explore.
            </p>
          </div>

          <aside
            aria-label="Sample training dashboard preview"
            className="preview-card"
          >
            <div className="preview-topline">
              <p className="preview-title">Your year at a glance</p>
              <span className="tag tag-live">
                <span aria-hidden="true" className="tag-dot" />
                SAMPLE DATA
              </span>
            </div>
            <p
              className="muted-copy"
              style={{ marginTop: "0.4rem", fontSize: "0.75rem" }}
            >
              Sample training snapshot
            </p>
            <div aria-hidden="true" className="chart">
              {bars.map((height, index) => (
                <div className="chart-column" key={`${days[index]}-${index}`}>
                  <span className="chart-bar" style={{ height: `${height}%` }} />
                  <span className="chart-label">{days[index]}</span>
                </div>
              ))}
            </div>
            <div className="stat-grid">
              <div className="stat-tile">
                <span className="stat-value">148</span>
                <span className="stat-label">sample workouts this year</span>
              </div>
              <div className="stat-tile">
                <span className="stat-value">12</span>
                <span className="stat-label">sample personal records</span>
              </div>
            </div>
          </aside>
        </section>

        <section aria-label="Rewind concept" className="feature-strip">
          <article className="feature">
            <p className="eyebrow">01 / Revisit</p>
            <h2>A cinematic year in review</h2>
            <p>
              A guided recap concept that turns the year&apos;s training history into
              milestones worth looking back on.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">02 / Track</p>
            <h2>Follow the PR timeline</h2>
            <p>
              A proposed timeline makes personal records and training highlights easy to
              follow across the year.
            </p>
          </article>
          <article className="feature">
            <p className="eyebrow">03 / Share</p>
            <h2>Keep the best moments</h2>
            <p>
              Exportable recap cards are part of the concept; sharing should always
              remain optional and under the athlete&apos;s control.
            </p>
          </article>
        </section>
      </main>
    </PageFrame>
  );
}
