import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, Zap, Calendar, Megaphone } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { newsApi, type NewsArticle } from "@/lib/api";
import { cn } from "@/lib/utils";

type NewsType = "update" | "event" | "announcement";

const TYPE_CONFIG: Record<NewsType, { label: string; color: string; bg: string; border: string; Icon: React.FC<{ size?: number; className?: string }> }> = {
  update:       { label: "Update",       color: "#00e5ff", bg: "rgba(0,229,255,0.07)",   border: "rgba(0,229,255,0.22)",  Icon: Zap },
  event:        { label: "Event",        color: "#ffd700", bg: "rgba(255,215,0,0.07)",   border: "rgba(255,215,0,0.22)",  Icon: Calendar },
  announcement: { label: "Announcement", color: "#ff6b00", bg: "rgba(255,107,0,0.07)",   border: "rgba(255,107,0,0.22)",  Icon: Megaphone },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function ArticleCard({ article, delay, featured }: { article: NewsArticle; delay: number; featured?: boolean }) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  const cfg = TYPE_CONFIG[article.type] ?? TYPE_CONFIG.announcement;
  const { Icon } = cfg;

  return (
    <div
      ref={ref}
      className={cn("reveal-hidden", visible && "reveal-visible")}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <Link
        to="/news"
        className="group flex flex-col h-full relative overflow-hidden transition-all duration-300"
        style={{
          clipPath: "polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px))",
          background: `linear-gradient(155deg, ${cfg.bg} 0%, rgba(8,8,8,0.98) 60%)`,
          border: `1px solid ${cfg.border.replace("0.22","0.12")}`,
          boxShadow: "0 4px 24px rgba(0,0,0,0.55)",
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.borderColor = cfg.border;
          (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 50px ${cfg.bg.replace("0.07","0.25")}, 0 4px 24px rgba(0,0,0,0.55)`;
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.borderColor = cfg.border.replace("0.22","0.12");
          (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 24px rgba(0,0,0,0.55)";
        }}
      >
        {/* Top accent */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none transition-all duration-300"
          style={{
            background: `linear-gradient(90deg, transparent, ${cfg.color} 30%, ${cfg.color} 70%, transparent)`,
            opacity: 0.35,
            boxShadow: "none",
          }}
        />

        {/* Image */}
        {article.image_url && (
          <div className="relative overflow-hidden" style={{ height: featured ? 220 : 160 }}>
            <img
              src={article.image_url}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              style={{ filter: "brightness(0.75) saturate(0.8)" }}
            />
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(to bottom, transparent 40%, rgba(8,8,8,0.95) 100%)` }}
            />
          </div>
        )}

        <div className="flex flex-col flex-1 px-5 py-4 gap-3">
          {/* Type badge + date */}
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 px-2 py-0.5"
              style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
            >
              <Icon size={10} />
              <span className="font-mono text-[0.58rem] tracking-[2px] uppercase">{cfg.label}</span>
            </div>
            <span className="font-mono text-[0.6rem] tracking-[1px] text-isle-text3">{formatDate(article.created_at)}</span>
          </div>

          {/* Title */}
          <h3
            className="font-heading leading-tight tracking-[1.5px] transition-colors duration-200 group-hover:text-white"
            style={{ fontSize: featured ? "1.4rem" : "1.1rem", color: "var(--text-1)" }}
          >
            {article.title}
          </h3>

          {/* Body excerpt */}
          <p className="font-mono text-[0.72rem] leading-relaxed text-isle-text3 flex-1 line-clamp-3">
            {article.body}
          </p>

          {/* Footer */}
          <div
            className="flex items-center justify-between pt-3 mt-auto"
            style={{ borderTop: `1px solid ${cfg.color}12` }}
          >
            <span className="font-mono text-[0.65rem] tracking-[2px] uppercase transition-colors duration-200 group-hover:brightness-125 flex items-center gap-1.5" style={{ color: cfg.color }}>
              Read more <ArrowRight size={10} />
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-20 opacity-30">
      <Megaphone size={32} className="text-isle-text3 mb-3" />
      <span className="font-mono text-[0.75rem] tracking-[2px] uppercase text-isle-text3">No news yet</span>
    </div>
  );
}

export default function NewsSection() {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();
  const [articles, setArticles] = useState<NewsArticle[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    newsApi.list()
      .then(data => setArticles(data.slice(0, 4)))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  const list = articles ?? [];

  return (
    <section className="relative py-16 sm:py-28 px-4 sm:px-8 overflow-hidden jungle-top jungle-glow-bottom">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 50% 45% at 75% 30%, rgba(0,229,255,0.025) 0%, transparent 65%),
            radial-gradient(ellipse 50% 45% at 25% 70%, rgba(255,107,0,0.025) 0%, transparent 65%),
            linear-gradient(180deg, rgba(7,7,7,1) 0%, rgba(9,9,9,1) 100%)
          `,
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.012,
          backgroundImage: "linear-gradient(rgba(0,229,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.6) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="max-w-screen-xl mx-auto relative z-10">
        {/* Header */}
        <div ref={ref} className={cn("reveal-hidden mb-8 sm:mb-14", visible && "reveal-visible")}>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-10" style={{ background: "#00e5ff", boxShadow: "0 0 6px #00e5ff" }} />
            <span className="font-mono text-[0.65rem] tracking-[5px] uppercase text-isle-green">// Latest News</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-8 mb-4">
            <h2
              className="font-heading leading-[0.88] tracking-[2px] uppercase"
              style={{ fontSize: "clamp(2.8rem, 6vw, 5rem)" }}
            >
              Server<br /><span style={{ color: "#00e5ff" }}>Updates</span>
            </h2>
          </div>
          <p className="font-mono text-[0.85rem] text-isle-text3 leading-relaxed max-w-sm">
            Announcements, events, and patch notes for The Pit server.
          </p>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 size={24} className="animate-spin" style={{ color: "#00e5ff" }} />
          </div>
        ) : list.length === 0 ? (
          <div className="grid"><EmptyState /></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {list.map((a, i) => (
              <ArticleCard
                key={a.id}
                article={a}
                delay={i * 70}
                featured={i === 0}
              />
            ))}
          </div>
        )}

        {/* View all */}
        {list.length > 0 && (
          <div className="mt-10 flex items-center justify-center">
            <Link
              to="/news"
              className="inline-flex items-center gap-2.5 px-8 py-3.5 font-mono text-[0.88rem] tracking-[3px] uppercase font-bold text-black transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
              style={{
                background: "linear-gradient(135deg,#0099bb,#00ccee)",
                clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))",
                boxShadow: "0 0 16px rgba(0,229,255,0.45),0 0 40px rgba(0,229,255,0.15)",
              }}
            >
              <ArrowRight size={14} />
              View All News
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
