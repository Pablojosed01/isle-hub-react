import { useState, useEffect } from "react";
import { Loader2, ArrowLeft, Megaphone, Zap, Calendar, Globe } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { newsApi, type NewsArticle } from "@/lib/api";
import { cn } from "@/lib/utils";

type FilterType = "all" | "update" | "event" | "announcement";

const TYPE_COLOR: Record<string, string> = {
  update: "#00e5ff", event: "#5aaa30", announcement: "#ffd700",
};

const FILTERS: { id: FilterType; label: string; Icon: React.ElementType }[] = [
  { id: "all",          label: "All",           Icon: Globe       },
  { id: "update",       label: "Updates",        Icon: Zap         },
  { id: "event",        label: "Events",         Icon: Calendar    },
  { id: "announcement", label: "Announcements",  Icon: Megaphone   },
];

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d < 1) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function ArticleReader({ article, onBack }: { article: NewsArticle; onBack: () => void }) {
  const color = TYPE_COLOR[article.type] ?? "#aaa";
  return (
    <AppLayout>
      <div className="max-w-3xl">
        <button onClick={onBack}
          className="flex items-center gap-2 font-mono text-[0.72rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-green transition-colors mb-8">
          <ArrowLeft size={11} /> Back to News
        </button>

        {article.image_url && (
          <div className="w-full aspect-video mb-8 overflow-hidden"
            style={{ clipPath: "polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%)" }}>
            <img src={article.image_url} alt="" className="w-full h-full object-cover" />
          </div>
        )}

        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <span className="font-mono text-[0.65rem] tracking-[3px] uppercase px-2.5 py-1"
            style={{ background: color + "15", color, border: `1px solid ${color}30` }}>
            {article.type}
          </span>
          <span className="font-mono text-[0.69rem] text-isle-text3">{timeAgo(article.created_at)}</span>
        </div>

        <h1 className="font-heading text-[clamp(1.5rem,4vw,2.2rem)] tracking-[3px] uppercase text-isle-text1 mb-8 leading-tight">
          {article.title}
        </h1>

        <div className="relative p-6 sm:p-8"
          style={{
            background: "rgba(255,255,255,0.02)",
            border: `1px solid ${color}18`,
            borderLeft: `3px solid ${color}50`,
          }}>
          <div className="absolute top-0 left-0 right-0 h-[1px]"
            style={{ background: `linear-gradient(90deg,${color}40,transparent)` }} />
          <p className="font-mono text-[0.84rem] text-isle-text2 leading-[1.85] whitespace-pre-wrap">
            {article.body}
          </p>
        </div>

        <div className="mt-6 pt-4 flex items-center justify-between" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <span className="font-mono text-[0.65rem] text-isle-text3">
            {new Date(article.created_at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </span>
          <button onClick={onBack}
            className="font-mono text-[0.65rem] tracking-[2px] uppercase text-isle-text3 hover:text-isle-green transition-colors">
            ← All News
          </button>
        </div>
      </div>
    </AppLayout>
  );
}

export default function NewsPage() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState<NewsArticle | null>(null);
  const [filter, setFilter]     = useState<FilterType>("all");

  useEffect(() => { document.title = "News | The Pit"; }, []);

  useEffect(() => {
    newsApi.list().then(setArticles).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (selected) return <ArticleReader article={selected} onBack={() => setSelected(null)} />;

  const filtered = filter === "all" ? articles : articles.filter(a => a.type === filter);
  const featured = filter === "all" ? filtered[0] : null;
  const gridArticles = featured ? filtered.slice(1) : filtered;

  return (
    <AppLayout>
      {/* Header */}
      <div className="relative mb-8 overflow-hidden px-7 py-6" style={{
        clipPath: "polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)",
        background: "linear-gradient(125deg, rgba(0,229,255,0.07) 0%, rgba(6,9,4,0.92) 60%)",
        border: "1px solid rgba(0,229,255,0.14)",
      }}>
        <div className="absolute top-0 left-0 right-0 h-[2px]" style={{
          background: "linear-gradient(90deg, #00e5ff 0%, #33eeff 20%, rgba(0,229,255,0.12) 60%, transparent 100%)",
          boxShadow: "0 0 14px rgba(0,229,255,0.35)",
        }} />
        <p className="font-mono text-[0.65rem] tracking-[5px] uppercase mb-1" style={{ color: "#5aaa30" }}>// The Pit</p>
        <h1 className="font-heading leading-none tracking-[3px] uppercase" style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "var(--text-1)" }}>
          News & Updates
        </h1>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-7 flex-wrap" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        {FILTERS.map(({ id, label, Icon }) => {
          const count = id === "all" ? articles.length : articles.filter(a => a.type === id).length;
          return (
            <button key={id} onClick={() => setFilter(id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 font-mono text-[0.72rem] tracking-[2px] uppercase transition-all border-b-2",
                filter === id
                  ? "text-isle-green border-isle-green"
                  : "text-isle-text3 hover:text-isle-text1 border-transparent"
              )}>
              <Icon size={11} />
              {label}
              {count > 0 && (
                <span className={cn("font-mono text-[0.6rem] px-1.5 py-0.5",
                  filter === id ? "text-isle-green" : "text-isle-text3")}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Loader2 size={20} className="animate-spin text-isle-text3" /></div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-mono text-[0.81rem] tracking-[3px] uppercase text-isle-text3">
            {filter === "all" ? "No articles yet" : `No ${filter}s yet`}
          </p>
        </div>
      ) : (
        <>
          {/* Featured article (only on "All" tab) */}
          {featured && (
            <button onClick={() => setSelected(featured)} className="w-full text-left mb-8 group">
              <div className="relative overflow-hidden"
                style={{ clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,0 100%)" }}>
                {featured.image_url ? (
                  <div className="relative aspect-[21/9]">
                    <img src={featured.image_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(8,10,6,0.95) 0%, rgba(8,10,6,0.3) 60%, transparent 100%)" }} />
                    <div className="absolute bottom-0 left-0 p-6 sm:p-8">
                      <span className="font-mono text-[0.65rem] tracking-[3px] uppercase px-2 py-1 mb-3 inline-block"
                        style={{ background: TYPE_COLOR[featured.type] + "25", color: TYPE_COLOR[featured.type], border: `1px solid ${TYPE_COLOR[featured.type]}40` }}>
                        {featured.type}
                      </span>
                      <h2 className="font-heading text-[clamp(1.2rem,3vw,1.8rem)] tracking-[3px] uppercase text-isle-text1 mt-2 mb-1">
                        {featured.title}
                      </h2>
                      <p className="font-mono text-[0.72rem] text-isle-text3">{timeAgo(featured.created_at)}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 sm:p-8 group-hover:bg-white/[0.02] transition-colors"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <span className="font-mono text-[0.65rem] tracking-[3px] uppercase px-2 py-1 mb-3 inline-block"
                      style={{ background: TYPE_COLOR[featured.type] + "15", color: TYPE_COLOR[featured.type] }}>
                      {featured.type}
                    </span>
                    <h2 className="font-heading text-[clamp(1.2rem,3vw,1.8rem)] tracking-[3px] uppercase text-isle-text1 mt-2 group-hover:text-isle-green transition-colors">
                      {featured.title}
                    </h2>
                    <p className="font-mono text-[0.78rem] text-isle-text3 mt-2 line-clamp-2">{featured.body}</p>
                  </div>
                )}
              </div>
            </button>
          )}

          {/* Article grid */}
          {gridArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {gridArticles.map(a => {
                const color = TYPE_COLOR[a.type] ?? "#aaa";
                return (
                  <button key={a.id} onClick={() => setSelected(a)}
                    className="text-left group p-5 hover:bg-white/[0.02] transition-all"
                    style={{ border: "1px solid rgba(255,255,255,0.07)", clipPath: "polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)" }}>
                    {a.image_url && (
                      <div className="aspect-video mb-4 overflow-hidden">
                        <img src={a.image_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      </div>
                    )}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-mono text-[0.6rem] tracking-[2px] uppercase px-1.5 py-0.5"
                        style={{ background: color + "15", color, border: `1px solid ${color}25` }}>
                        {a.type}
                      </span>
                      <span className="font-mono text-[0.65rem] text-isle-text3">{timeAgo(a.created_at)}</span>
                    </div>
                    <h3 className="font-heading text-[1rem] tracking-[2px] uppercase text-isle-text1 mb-2 group-hover:text-isle-green transition-colors line-clamp-2">
                      {a.title}
                    </h3>
                    <p className="font-mono text-[0.72rem] text-isle-text3 line-clamp-2">{a.body}</p>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}
