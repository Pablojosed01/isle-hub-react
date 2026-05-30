import { Link } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const LAST_UPDATED = "May 25, 2026";

export default function TermsPage() {
  return (
    <div className="min-h-screen text-isle-text1" style={{ background: "var(--surface-1)" }}>
      <div className="grain-overlay" />
      <Navbar />

      <main className="max-w-3xl mx-auto px-6 pt-36 pb-24">
        <p className="font-mono text-[0.72rem] tracking-[5px] uppercase text-isle-green mb-3">// Legal</p>
        <h1 className="font-heading text-[clamp(2.4rem,5vw,3.6rem)] tracking-[4px] uppercase leading-none mb-2">
          Terms of Service
        </h1>
        <p className="font-mono text-[0.72rem] tracking-[2px] text-isle-text3 mb-12">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="space-y-10 font-mono text-[0.88rem] leading-relaxed text-isle-text2">

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">1. Acceptance</h2>
            <p>
              By accessing or using thepit-isle.com ("the Site"), you agree to be bound by these
              Terms of Service. If you do not agree, do not use the Site. The Pit is an unofficial
              fan community and is not affiliated with Alderon Games or The Isle.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">2. Eligibility</h2>
            <p>
              You must own a legitimate copy of The Isle on Steam to use this platform. By signing
              in, you confirm you are the rightful owner of the Steam account used.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">3. User Conduct</h2>
            <p>You agree not to:</p>
            <ul className="space-y-2 list-none mt-3">
              {[
                "Exploit bugs or glitches in the Fossil economy or marketplace for personal gain",
                "Use automated tools, bots, or scripts to interact with the Site",
                "Impersonate other players or staff members",
                "Post offensive, harassing, or harmful content",
                "Attempt to access other users' accounts or data",
                "Attempt to reverse-engineer, scrape, or disrupt the Site's infrastructure",
              ].map(item => (
                <li key={item} className="flex gap-3">
                  <span className="text-isle-orange flex-shrink-0">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">4. Virtual Currency (Fossils)</h2>
            <p>
              Fossils are an in-platform virtual currency with no real-world monetary value. They
              cannot be exchanged for real money. We reserve the right to adjust Fossil balances,
              reverse fraudulent transactions, or reset the economy at any time. Fossils are not
              your property — they are a revocable license to use an in-platform feature.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">5. Marketplace</h2>
            <p>
              All marketplace transactions are final once confirmed. We are not responsible for
              disputes between buyers and sellers. We reserve the right to remove any listing that
              violates these terms or the server rules.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">6. Patreon & Supporter Perks</h2>
            <p>
              Patreon supporter tiers unlock cosmetic and community perks on this platform. Patreon
              payments are processed by Patreon, not by us. We do not control Patreon's billing.
              Perks are subject to change and do not constitute a purchase of goods or services
              from The Pit directly.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">7. Account Suspension</h2>
            <p>
              We reserve the right to suspend or permanently ban any account that violates these
              terms, the server rules, or that we determine is harmful to the community. Banned
              accounts forfeit their fragment balance and marketplace listings.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">8. Disclaimer of Warranties</h2>
            <p>
              The Site is provided "as is" without warranties of any kind. We do not guarantee
              uninterrupted access, data accuracy, or that the server will remain online. Use the
              platform at your own risk.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">9. Changes to These Terms</h2>
            <p>
              We may update these terms at any time. Continued use of the Site after changes are
              posted constitutes acceptance of the new terms. The "Last updated" date at the top of
              this page will reflect any changes.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">10. Contact</h2>
            <p>
              Questions about these terms? Reach us on the{" "}
              <a
                href="https://discord.gg/gzr4wVf"
                target="_blank"
                rel="noopener noreferrer"
                className="text-isle-orange hover:text-isle-green transition-colors"
              >
                The Pit Discord server
              </a>
              .
            </p>
          </section>

        </div>

        <div className="mt-16 pt-8 flex gap-6" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <Link to="/privacy" className="font-mono text-[0.78rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-orange transition-colors">
            Privacy Policy →
          </Link>
          <Link to="/" className="font-mono text-[0.78rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-green transition-colors">
            Back to Home →
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
