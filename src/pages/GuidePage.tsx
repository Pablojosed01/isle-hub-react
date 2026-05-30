import { useState } from "react";
import { BookOpen, ChevronDown, ChevronRight, Terminal, Zap, ListChecks, Calendar, Newspaper, Users, Gem, Shield } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { cn } from "@/lib/utils";

interface Section {
  id: string;
  icon: React.ElementType;
  color: string;
  title: string;
  content: React.ReactNode;
}

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.08)", marginBottom: "1px" }}>
      <button onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/[0.02] transition-colors"
        style={{ background: open ? "rgba(90,170,48,0.04)" : "transparent" }}>
        <span className="font-mono text-[0.82rem] text-isle-text1">{title}</span>
        {open ? <ChevronDown size={14} className="text-isle-text3 flex-shrink-0" /> : <ChevronRight size={14} className="text-isle-text3 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-5 pt-1 font-mono text-[0.78rem] text-isle-text2 leading-relaxed space-y-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <code className="px-1.5 py-0.5 font-mono text-[0.78rem] rounded-sm"
      style={{ background: "rgba(90,170,48,0.1)", color: "#5aaa30", border: "1px solid rgba(90,170,48,0.2)" }}>
      {children}
    </code>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 items-start">
      <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[0.65rem] font-bold text-black mt-0.5"
        style={{ background: "#5aaa30" }}>
        {n}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

const SECTIONS: Section[] = [
  {
    id: "quests",
    icon: ListChecks,
    color: "#5aaa30",
    title: "Managing Quests",
    content: (
      <div className="flex flex-col gap-3">
        <p>Quests are created and managed from the Admin Panel → Quests tab. No code changes needed.</p>
        <Accordion title="Creating a new quest" defaultOpen>
          <div className="space-y-2">
            <Step n={1}>Go to <Code>/admin</Code> → click the <strong>Quests</strong> tab.</Step>
            <Step n={2}>Click <strong>New Quest</strong>.</Step>
            <Step n={3}>Fill in: <strong>Title</strong>, <strong>Type</strong> (daily/weekly/permanent), <strong>Rarity</strong>, <strong>Objective Type</strong>, <strong>Objective Count</strong>, and <strong>Reward</strong>.</Step>
            <Step n={4}>Toggle <strong>Active</strong> to make it visible to players. Click Create.</Step>
          </div>
        </Accordion>
        <Accordion title="Objective types (what triggers quest progress)">
          <p className="mb-2">These are the internal event names that track progress:</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["checkin", "Daily check-in button"],
              ["buy_listing", "Buy from marketplace"],
              ["sell_listing", "Create a marketplace listing"],
              ["send_fragments", "Gift Fossils to a player"],
              ["gift_dino", "Gift a dino to a player"],
              ["place_bid", "Place an auction bid"],
              ["win_auction", "Win an auction"],
              ["send_message", "Send a chat message"],
              ["add_friend", "Add a friend"],
            ].map(([type, desc]) => (
              <div key={type} className="text-[0.72rem]">
                <Code>{type}</Code>
                <span className="text-isle-text3 ml-2">{desc}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-isle-text3">Set <strong>Objective Count</strong> to how many times the action must be done.</p>
        </Accordion>
        <Accordion title="Editing or deactivating a quest">
          <Step n={1}>Find the quest in the Quests tab.</Step>
          <Step n={2}>Click the pencil icon to edit, or the eye icon to toggle active/inactive.</Step>
          <Step n={3}>Deactivated quests stay in the database but won't appear to players.</Step>
        </Accordion>
      </div>
    ),
  },
  {
    id: "events",
    icon: Calendar,
    color: "#ffd700",
    title: "Creating Events & Seasons",
    content: (
      <div className="flex flex-col gap-3">
        <p>Events are created in Admin Panel → Events tab. They appear on the public <Code>/events</Code> page with live countdown timers.</p>
        <Accordion title="Creating a server event" defaultOpen>
          <div className="space-y-2">
            <Step n={1}>Go to <Code>/admin</Code> → click <strong>Events</strong> tab.</Step>
            <Step n={2}>Click <strong>New Event</strong>.</Step>
            <Step n={3}>Set <strong>Title</strong>, <strong>Type</strong>, <strong>Starts At</strong>, and optionally <strong>Ends At</strong>.</Step>
            <Step n={4}>Toggle <strong>Active / Visible</strong> to publish it. Click Create.</Step>
          </div>
        </Accordion>
        <Accordion title="Event types">
          {[
            ["Event", "General server event (e.g. migration event, special herd)"],
            ["Season", "A new server season with meta changes"],
            ["Double XP", "Bonus XP or growth rate weekend"],
            ["Tournament", "Player-vs-player competitive event"],
            ["Maintenance", "Planned downtime"],
            ["Other", "Anything else"],
          ].map(([t, d]) => (
            <div key={t} className="mb-1"><Code>{t}</Code> — {d}</div>
          ))}
        </Accordion>
        <Accordion title="Notes">
          <p>• Events without an end date show as "Ongoing — no end date".</p>
          <p>• Ended events (past their end date) still appear but faded.</p>
          <p>• Set Active = off to hide an event without deleting it.</p>
        </Accordion>
      </div>
    ),
  },
  {
    id: "news",
    icon: Newspaper,
    color: "#00e5ff",
    title: "Publishing News Articles",
    content: (
      <div className="flex flex-col gap-3">
        <p>News articles appear on the <Code>/news</Code> page. Draft articles are only visible in the admin panel.</p>
        <Accordion title="Creating a news article" defaultOpen>
          <div className="space-y-2">
            <Step n={1}>Go to <Code>/admin</Code> → <strong>News</strong> tab.</Step>
            <Step n={2}>Click <strong>New Article</strong>.</Step>
            <Step n={3}>Fill in Title, Type (Update / Event / Announcement), and Body.</Step>
            <Step n={4}>Toggle <strong>Published</strong> to make it public. Click Create.</Step>
          </div>
        </Accordion>
        <Accordion title="Article types">
          <div><Code>Update</Code> — Server patches, balance changes</div>
          <div><Code>Event</Code> — Server events and seasons</div>
          <div><Code>Announcement</Code> — Community-wide notices</div>
        </Accordion>
      </div>
    ),
  },
  {
    id: "users",
    icon: Users,
    color: "#d4520a",
    title: "Managing Players",
    content: (
      <div className="flex flex-col gap-3">
        <p>All user management happens in <Code>/admin</Code> → Users tab.</p>
        <Accordion title="Changing a player's role">
          <Step n={1}>Find the player in the Users table (use the search bar).</Step>
          <Step n={2}>Click the Role dropdown in their row and select the new role.</Step>
          <p className="text-isle-text3 mt-2">Roles: <Code>user</Code> → <Code>vip</Code> → <Code>moderator</Code> → <Code>admin</Code></p>
        </Accordion>
        <Accordion title="Setting Patreon tier manually">
          <p>If a player's Patreon isn't linking correctly, you can set their tier manually via the Tier dropdown in the Users table.</p>
        </Accordion>
        <Accordion title="Banning a player">
          <Step n={1}>Find the player in Users.</Step>
          <Step n={2}>Click the ban icon (UserX). Click again to unban.</Step>
          <p className="text-isle-text3 mt-2">Banned players cannot use protected routes (marketplace, storage, etc.).</p>
        </Accordion>
        <Accordion title="Granting Fossils to a player">
          <Step n={1}>Click the gem icon next to a player.</Step>
          <Step n={2}>Enter the amount and click Grant.</Step>
          <p className="text-isle-text3 mt-2">This creates a fragment_transaction record for accountability.</p>
        </Accordion>
      </div>
    ),
  },
  {
    id: "fossils",
    icon: Gem,
    color: "#ffd700",
    title: "Fossil Economy",
    content: (
      <div className="flex flex-col gap-3">
        <p>Fossils (the in-site currency) flow through several mechanisms:</p>
        <Accordion title="Where do Fossils come from?">
          <div><Code>Daily Claim</Code> — 50–500 depending on streak and tier</div>
          <div><Code>Quest Rewards</Code> — Completing quests</div>
          <div><Code>Selling on Marketplace</Code> — After 5% fee</div>
          <div><Code>Winning Auctions</Code> — Seller receives bid amount</div>
          <div><Code>Admin Grants</Code> — Manual grants from admin panel</div>
        </Accordion>
        <Accordion title="Where do Fossils go?">
          <div><Code>Marketplace Purchases</Code> — Buyer pays listing price</div>
          <div><Code>Auction Bids</Code> — Locked immediately, refunded if outbid</div>
          <div><Code>Teleport</Code> — Costs vary by destination</div>
          <div><Code>Shop Items</Code> — Storage slots, boosts</div>
          <div><Code>Listing Fee</Code> — 5% of listing/auction price on creation</div>
          <div><Code>Gifting</Code> — Direct player-to-player transfers</div>
        </Accordion>
        <Accordion title="Viewing the economy">
          <p>Admin → Transactions shows all recent fragment movements.</p>
          <p>Admin → Overview shows total Fossils in circulation.</p>
        </Accordion>
      </div>
    ),
  },
  {
    id: "deploy",
    icon: Terminal,
    color: "#888",
    title: "Deploying Changes",
    content: (
      <div className="flex flex-col gap-3">
        <p>There are two separate deployments: the <strong>frontend</strong> (Cloudflare Pages) and the <strong>backend API</strong> (Railway).</p>
        <Accordion title="Deploying the frontend (site changes)" defaultOpen>
          <div className="space-y-2">
            <Step n={1}>Open a terminal in <Code>zeanium-safe/</Code> (the source folder).</Step>
            <Step n={2}>Run <Code>npm run build</Code>. This creates the <Code>dist/</Code> folder.</Step>
            <Step n={3}>Copy the <Code>dist/</Code> folder to <Code>zeanium-deploy_1/</Code>.</Step>
            <Step n={4}>In <Code>zeanium-deploy_1/</Code>, run: <Code>wrangler pages deploy dist --project-name thepit</Code></Step>
          </div>
        </Accordion>
        <Accordion title="Deploying the backend (API changes)">
          <div className="space-y-2">
            <Step n={1}>Make changes in <Code>isle-hub-api/</Code>.</Step>
            <Step n={2}>Run <Code>git add .</Code> and <Code>git commit -m "message"</Code>.</Step>
            <Step n={3}>Run <Code>git push</Code> — Railway auto-deploys on push.</Step>
          </div>
        </Accordion>
        <Accordion title="Stripe webhook (special flag)">
          <p>The stripe-webhook route needs <Code>--no-verify-jwt</Code> when deploying to Cloudflare Pages. This is already configured but important to remember if you ever see auth errors on webhook endpoints.</p>
        </Accordion>
      </div>
    ),
  },
  {
    id: "supabase",
    icon: Shield,
    color: "#00e5ff",
    title: "Supabase Database",
    content: (
      <div className="flex flex-col gap-3">
        <p>The database (Supabase) holds all user data, dinos, marketplace listings, etc. You rarely need to touch it directly, but here's what to know:</p>
        <Accordion title="Key tables" defaultOpen>
          {[
            ["users", "All player accounts — role, tier, fragments, ban status"],
            ["stored_dinos", "Player dino storage"],
            ["marketplace_listings", "Active/sold listings"],
            ["marketplace_auctions", "Auction house listings"],
            ["auction_bids", "Individual bids on auctions"],
            ["quests", "Quest definitions (editable via admin panel)"],
            ["user_quests", "Per-player quest progress"],
            ["server_events", "Events shown on /events page (editable via admin)"],
            ["chat_messages", "Persistent chat history (last 50 per room on load)"],
            ["notifications", "In-app notification system"],
            ["audit_logs", "Admin action history"],
          ].map(([table, desc]) => (
            <div key={table} className="mb-1 text-[0.75rem]"><Code>{table}</Code> — <span className="text-isle-text3">{desc}</span></div>
          ))}
        </Accordion>
        <Accordion title="Auction tables — require manual SQL setup">
          <p className="mb-2">If the auction system isn't working, run this SQL in Supabase → SQL Editor:</p>
          <pre className="text-[0.65rem] p-3 overflow-x-auto leading-relaxed"
            style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.08)", color: "#5aaa30" }}>
{`CREATE TABLE marketplace_auctions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID REFERENCES users(id) NOT NULL,
  species TEXT NOT NULL,
  rarity TEXT NOT NULL,
  level INT NOT NULL,
  start_price INT NOT NULL,
  buyout_price INT,
  current_bid INT,
  current_bidder_id UUID REFERENCES users(id),
  bid_count INT DEFAULT 0,
  growth INT DEFAULT 100,
  prime BOOLEAN DEFAULT false,
  mutations INT DEFAULT 0,
  dino_name TEXT,
  status TEXT DEFAULT 'active',
  ends_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE auction_bids (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  auction_id UUID REFERENCES marketplace_auctions(id)
    ON DELETE CASCADE NOT NULL,
  bidder_id UUID REFERENCES users(id) NOT NULL,
  amount INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE server_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'event',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  image_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`}
          </pre>
        </Accordion>
      </div>
    ),
  },
];

export default function GuidePage() {
  const [activeSection, setActiveSection] = useState<string | null>(null);

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6"
        style={{
          clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
          background: "linear-gradient(125deg, rgba(90,170,48,0.07) 0%, rgba(6,9,4,0.92) 60%)",
          border: "1px solid rgba(90,170,48,0.14)",
        }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(90deg, #5aaa30 0%, #7bcc4a 20%, rgba(90,170,48,0.1) 60%, transparent 100%)", boxShadow: "0 0 14px rgba(90,170,48,0.35)" }} />
        <div className="flex items-center gap-4">
          <BookOpen size={22} style={{ color: "#5aaa30" }} />
          <div>
            <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// Admin Reference</p>
            <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>Site Management Guide</h1>
            <p className="font-mono text-[0.75rem] text-isle-text3 mt-2">How to manage The Pit without touching code.</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        {/* Sidebar nav */}
        <div className="lg:sticky lg:top-6 self-start">
          <p className="font-mono text-[0.6rem] tracking-[3px] uppercase text-isle-text3 mb-3 px-1">Sections</p>
          <div className="flex flex-col gap-0.5">
            {SECTIONS.map(s => {
              const Icon = s.icon;
              return (
                <button key={s.id}
                  onClick={() => setActiveSection(activeSection === s.id ? null : s.id)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 text-left transition-all font-mono text-[0.75rem] tracking-[0.5px]",
                    activeSection === s.id ? "bg-white/[0.04]" : "hover:bg-white/[0.02]"
                  )}
                  style={{
                    border: `1px solid ${activeSection === s.id ? s.color + "30" : "rgba(255,255,255,0.06)"}`,
                    color: activeSection === s.id ? s.color : "rgba(255,255,255,0.5)",
                  }}>
                  <Icon size={12} />
                  {s.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-6">
          {SECTIONS.filter(s => !activeSection || s.id === activeSection).map(s => {
            const Icon = s.icon;
            return (
              <div key={s.id} style={{ border: `1px solid ${s.color}18` }}>
                <div className="flex items-center gap-3 px-6 py-5"
                  style={{ borderBottom: `1px solid ${s.color}15`, background: `${s.color}05` }}>
                  <div className="w-8 h-8 flex items-center justify-center" style={{ background: `${s.color}12`, border: `1px solid ${s.color}25` }}>
                    <Icon size={15} style={{ color: s.color }} />
                  </div>
                  <h2 className="font-heading text-[1.05rem] tracking-[2px] uppercase" style={{ color: s.color }}>{s.title}</h2>
                </div>
                <div className="p-6 font-mono text-[0.78rem] text-isle-text2 leading-relaxed">
                  {s.content}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
