import Link from "next/link";
import { HeroPlate } from "@/components/rewind/hero-plate";
import { PageFrame } from "@/components/site-layout";
import { GROUP_COLORS } from "@/lib/rewind/disc";

export default function Home() {
  return (
    <PageFrame>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Your lifting year, on one plate.</h1>
            <p>
              Rewind turns your Hevy log into a short film of your year, a timeline of
              every record, and cards worth sharing.
            </p>
            <div className="actions">
              <Link className="button" href="/rewind?demo=year">
                Watch a sample year
              </Link>
              <Link className="button button--quiet" href="/connect">
                Connect Hevy
              </Link>
            </div>
          </div>
          <div className="hero-plate">
            <HeroPlate />
          </div>
        </section>

        <section className="reading">
          <h2>How to read the plate</h2>
          <dl>
            <div>
              <dt>
                <i className="swatch swatch--spoke" /> One spoke is one day
              </dt>
              <dd>
                January starts at the top and the year runs clockwise. Gaps are rest.
              </dd>
            </div>
            <div>
              <dt>Longer means more work</dt>
              <dd>Length counts working sets. Warm-ups are left out.</dd>
            </div>
            <div>
              <dt>
                <i className="swatch" style={{ background: GROUP_COLORS.push }} />
                <i className="swatch" style={{ background: GROUP_COLORS.pull }} />
                <i className="swatch" style={{ background: GROUP_COLORS.legs }} /> Push,
                pull, legs
              </dt>
              <dd>A missing color is a muscle group you stopped training.</dd>
            </div>
            <div>
              <dt>
                <i className="swatch swatch--dot" /> A dot on the rim is a record
              </dt>
              <dd>Bigger dots are days when more than one fell.</dd>
            </div>
          </dl>
        </section>

        <section className="parts">
          <Link href="/rewind?demo=year">
            <h2>Watch</h2>
            <p>
              About ninety seconds on what your year was really like: the lift you kept
              coming back to, the break you came back from, the weeks your records came
              in.
            </p>
          </Link>
          <Link href="/timeline?demo=year">
            <h2>Scrub</h2>
            <p>
              Turn the plate to any day and see how strong you were by then, and which
              records you had set.
            </p>
          </Link>
          <Link href="/cards?demo=year">
            <h2>Share</h2>
            <p>
              Pick a design and choose which numbers go on it. The image is made in your
              browser and goes nowhere unless you send it.
            </p>
          </Link>
        </section>
      </main>
    </PageFrame>
  );
}
