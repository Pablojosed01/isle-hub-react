import { Link } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const LAST_UPDATED = "May 25, 2026";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen text-isle-text1" style={{ background: "var(--surface-1)" }}>
      <div className="grain-overlay" />
      <Navbar />

      <main className="max-w-3xl mx-auto px-6 pt-36 pb-24">
        <p className="font-mono text-[0.72rem] tracking-[5px] uppercase text-isle-green mb-3">// Legal</p>
        <h1 className="font-heading text-[clamp(2.4rem,5vw,3.6rem)] tracking-[4px] uppercase leading-none mb-2">
          Privacy Policy
        </h1>
        <p className="font-mono text-[0.72rem] tracking-[2px] text-isle-text3 mb-12">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="space-y-10 font-mono text-[0.88rem] leading-relaxed text-isle-text2">

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">1. Overview</h2>
            <p>
              The Pit ("we", "us", "our") operates thepit-isle.com, an unofficial community hub for
              The Isle Evrima game server. This policy explains what data we collect, how we use it,
              and your rights regarding that data.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">2. Data We Collect</h2>
            <ul className="space-y-2 list-none">
              {[
                { label: "Steam ID & username", desc: "Collected when you sign in via Steam OpenID. Used to identify your account." },
                { label: "Discord ID", desc: "Collected only if you choose to link your Discord account. Used to display your Discord connection." },
                { label: "Patreon ID & tier", desc: "Collected only if you link your Patreon account. Used to determine supporter perks." },
                { label: "Avatar URL", desc: "Your Steam profile picture URL, used to display your avatar across the site." },
                { label: "Activity data", desc: "Last-seen timestamps, Fossil balances, marketplace listings, and friend connections you create within the platform." },
              ].map(({ label, desc }) => (
                <li key={label} className="flex gap-3">
                  <span className="text-isle-orange flex-shrink-0">—</span>
                  <span><span className="text-isle-text1">{label}:</span> {desc}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">3. How We Use Your Data</h2>
            <ul className="space-y-2 list-none">
              {[
                "To authenticate your account and maintain your session",
                "To display your profile, username, and avatar to other users",
                "To manage your Fossil balance, marketplace listings, and storage",
                "To send in-app notifications for events relevant to your account (e.g. a dino you listed was sold)",
                "To determine Patreon supporter tier and apply perks",
              ].map(item => (
                <li key={item} className="flex gap-3">
                  <span className="text-isle-orange flex-shrink-0">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">4. Data Sharing</h2>
            <p>
              We do not sell, rent, or share your personal data with third parties for marketing
              purposes. Your data may be processed by the following services to operate the platform:
            </p>
            <ul className="space-y-2 list-none mt-3">
              {[
                { name: "Supabase", purpose: "Database hosting and authentication token storage" },
                { name: "Railway", purpose: "Backend API hosting" },
                { name: "Cloudflare Pages", purpose: "Frontend hosting" },
                { name: "Steam (Valve)", purpose: "Login authentication via OpenID" },
                { name: "Discord", purpose: "Optional account linking via OAuth" },
                { name: "Patreon", purpose: "Optional supporter tier verification via OAuth" },
              ].map(({ name, purpose }) => (
                <li key={name} className="flex gap-3">
                  <span className="text-isle-orange flex-shrink-0">—</span>
                  <span><span className="text-isle-text1">{name}:</span> {purpose}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">5. Cookies & Sessions</h2>
            <p>
              We use a single HTTP-only cookie (<code className="text-isle-orange">refresh_token</code>) to
              maintain your login session. This cookie is not used for tracking or advertising. It
              expires after 7 days of inactivity.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">6. Your Rights</h2>
            <p>You may at any time:</p>
            <ul className="space-y-2 list-none mt-3">
              {[
                "Unlink your Discord or Patreon account from Settings",
                "Request deletion of your account and associated data by contacting us on Discord",
                "Request a copy of the data we hold about you",
              ].map(item => (
                <li key={item} className="flex gap-3">
                  <span className="text-isle-orange flex-shrink-0">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">7. Data Retention</h2>
            <p>
              Account data is retained as long as your account exists. If you request deletion, we
              will remove your personal data within 30 days. Anonymised activity logs (fragment
              transactions, marketplace history) may be retained for integrity purposes with all
              identifying information removed.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-[1.3rem] tracking-[3px] uppercase text-isle-text1 mb-3">8. Contact</h2>
            <p>
              For privacy-related requests, reach us on the{" "}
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
          <Link to="/terms" className="font-mono text-[0.78rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-orange transition-colors">
            Terms of Service →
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
