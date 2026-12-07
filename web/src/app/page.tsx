import { ArrowDown, ArrowRight, Download, LayoutGrid, Layers3, Monitor, Pause, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ProductPreview } from "@/components/product-preview";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme-toggle";
import { env } from "@/lib/env";
import { brandIcon, brandName, planPrices } from "@/lib/site";
import "./landing.css";

export default function Home() {
  return (
    <div className="landing">
      <a href="#main" className="landing-skip">Skip to content</a>
      <header className="landing-header">
        <div className="landing-container landing-nav">
          <Link href="/" className="landing-brand"><Image src={brandIcon} width={36} height={36} alt="" priority />{brandName}</Link>
          <nav aria-label="Primary navigation">
            <a href="#preview">Preview</a>
            <a href="#workflow">How it works</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <div className="landing-account">
            <ThemeToggle />
            <Link href="/dashboard" className="landing-button landing-secondary">Dashboard <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </header>

      <main id="main">
        <div className="landing-hero-band">
          <section className="landing-container landing-hero" aria-labelledby="landing-title">
            <div className="landing-intro">
              <p className="landing-label">Chrome profile mirroring for Windows</p>
              <h1 id="landing-title">One action.<br /><span>Every profile.</span></h1>
              <p className="landing-lead">Mirror clicks, typing, scrolling, and navigation from one Chrome profile to up to 24 others in real time.</p>
              <div className="landing-actions">
                <a className="landing-button landing-primary" href={env.NEXT_PUBLIC_DOWNLOAD_URL}><Download size={18} aria-hidden="true" /> Download for Windows</a>
                <a className="landing-button landing-secondary" href="#preview">Try the preview <ArrowDown size={16} aria-hidden="true" /></a>
              </div>
              <p className="landing-requirements"><Monitor size={15} aria-hidden="true" /> Windows 10 or 11 · Google Chrome required</p>
            </div>
            <ProductPreview />
          </section>
        </div>

        <section className="landing-container landing-section" id="workflow" aria-labelledby="workflow-title">
          <p className="landing-label">How it works</p>
          <h2 id="workflow-title">Set up once. Stay in control.</h2>
          <div className="landing-feature-grid">
            <article>
              <Layers3 size={25} aria-hidden="true" />
              <h3>Choose your profiles</h3>
              <p>Pick a leader and up to 24 followers. Each profile keeps its own Chrome logins and browser data.</p>
            </article>
            <article>
              <Pause size={25} aria-hidden="true" />
              <h3>Mirror in real time</h3>
              <p>Use the leader as usual. Pause and resume mirroring without closing your windows or tabs.</p>
            </article>
            <article>
              <LayoutGrid size={25} aria-hidden="true" />
              <h3>Pick your workspace</h3>
              <p>Tile your windows, keep the leader in view, or restore the layout you used last.</p>
            </article>
          </div>
        </section>

        <section className="landing-details-band" aria-labelledby="details-title">
          <div className="landing-container landing-section landing-details">
            <header>
              <p className="landing-label">Session details</p>
              <h2 id="details-title">One workflow, separate accounts.</h2>
              <p className="landing-lead">Set up each Chrome profile once. Mirrivo keeps its browser data on your PC so you can return to the same logins in your next session.</p>
              <a className="landing-source" href={env.NEXT_PUBLIC_GITHUB_REPO}>View the source on GitHub <ArrowRight size={15} aria-hidden="true" /></a>
            </header>
            <div className="landing-answers">
              <details open>
                <summary>What does Mirrivo mirror? <Plus size={19} aria-hidden="true" /></summary>
                <p>Clicks, typing, scrolling, navigation, and tab changes from the leader. You can choose whether to sync full field values or preserve each follower’s existing input.</p>
              </details>
              <details>
                <summary>What happens when I pause? <Plus size={19} aria-hidden="true" /></summary>
                <p>Follower windows and tabs stay open while you work in the leader. Resume to continue mirroring. Stop the session to close the managed Chrome windows.</p>
              </details>
              <details>
                <summary>How do I move to another PC? <Plus size={19} aria-hidden="true" /></summary>
                <p>Release the current computer from your dashboard, then paste your license key into Mirrivo on the new computer. Your license can be active on one computer at a time.</p>
              </details>
            </div>
          </div>
        </section>

        <section className="landing-container landing-section landing-pricing" id="pricing" aria-labelledby="pricing-title">
          <div>
            <p className="landing-label">Pricing</p>
            <h2 id="pricing-title">Get a license</h2>
            <p className="landing-lead">Sign in to buy a license or redeem an access code. Copy the key from your dashboard into the Windows app.</p>
          </div>
          <div className="landing-plan-grid">
            <article className="landing-plan">
              <h3>Annual</h3>
              <p><strong>${planPrices.annual / 100}</strong> / year</p>
              <Link className="landing-button landing-secondary" href="/dashboard#annual">Choose annual <ArrowRight size={16} aria-hidden="true" /></Link>
            </article>
            <article className="landing-plan landing-plan-featured">
              <h3>Lifetime</h3>
              <p><strong>${planPrices.lifetime / 100}</strong> one time</p>
              <Link className="landing-button landing-primary" href="/dashboard#lifetime">Choose lifetime <ArrowRight size={16} aria-hidden="true" /></Link>
            </article>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
