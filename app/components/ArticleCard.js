import Link from "next/link";
import { categoryLabel } from "@/lib/data";
import Avatar from "./Avatar";

// Covers for articles without a photo, varied by practice area.
const COVERS = [
  { bg: "linear-gradient(135deg, #211D1A 0%, #46382A 100%)", line: "#E7A45D", text: "#FAF5EA" },
  { bg: "linear-gradient(135deg, #C6752B 0%, #E7A45D 100%)", line: "#FAF5EA", text: "#211D1A" },
  { bg: "linear-gradient(135deg, #F1E9D8 0%, #E9D7B4 100%)", line: "#C6752B", text: "#211D1A" },
];

function readingMinutes(article) {
  const text = [article.excerpt, article.background, article.commercial, article.legal, article.interview].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
}

function Cover({ article }) {
  if (article.image_url) {
    return <img src={article.image_url} alt="" loading="lazy" className="w-full aspect-[16/9] object-cover transition-transform duration-500 group-hover:scale-[1.04]" />;
  }
  const seed = [...(article.category_id || "")].reduce((n, c) => n + c.charCodeAt(0), 0);
  const cover = COVERS[seed % COVERS.length];
  return (
    <div className="relative w-full aspect-[16/9] flex items-end p-5" style={{ background: cover.bg }}>
      <svg viewBox="0 0 200 120" className="absolute right-0 top-0 h-full transition-transform duration-500 group-hover:scale-110" aria-hidden="true">
        {[[110, 30], [150, 30], [190, 30], [130, 65], [170, 65], [150, 100], [190, 100]].map(([x, y]) => (
          <polygon key={`${x}-${y}`} points={`${x},${y - 22} ${x + 19},${y - 11} ${x + 19},${y + 11} ${x},${y + 22} ${x - 19},${y + 11} ${x - 19},${y - 11}`} fill="none" stroke={cover.line} strokeWidth="1" opacity="0.5" />
        ))}
      </svg>
      <span className="relative font-display font-semibold text-[19px] leading-tight max-w-[70%]" style={{ color: cover.text }}>
        {categoryLabel(article.category_id)}
      </span>
    </div>
  );
}

export default function ArticleCard({ article }) {
  const author = article.profiles?.name;
  return (
    <Link href={`/news/${article.slug}`} className="card card-clickable group flex flex-col h-full overflow-hidden p-0">
      <div className="overflow-hidden"><Cover article={article} /></div>
      <div className="flex flex-col flex-1 p-5">
        {/* Covers without a photo already name the practice area. */}
        {article.image_url && (
          <span className="self-start text-[10.5px] font-mono uppercase tracking-wide bg-amber/10 text-amber px-2.5 py-1 rounded-full mb-3">{categoryLabel(article.category_id)}</span>
        )}
        <h3 className="text-[17px] font-semibold leading-snug line-clamp-3 transition-colors group-hover:text-amber">{article.title}</h3>
        <p className="text-[13.5px] text-charcoal-soft mt-2.5 leading-relaxed line-clamp-3">{article.excerpt}</p>
        <div className="flex items-center gap-2.5 mt-auto pt-4">
          <Avatar photo={article.profiles?.photo_url} name={author} size={30} />
          <div className="text-[12px] leading-tight">
            <div className="font-semibold">{author}</div>
            <div className="text-charcoal-soft mt-0.5">
              {new Date(article.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {readingMinutes(article)} min read
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
