import { ExternalLink } from "lucide-react";
import { safeLink } from "@/lib/sources";

// The sources at the bottom of an article. Renders nothing when there are none.
export default function SourceList({ sources, className = "" }) {
  const list = Array.isArray(sources) ? sources.filter((s) => s && typeof s.title === "string" && s.title) : [];
  if (list.length === 0) return null;

  return (
    <div className={`card ${className}`}>
      <h4 className="text-[11px] font-mono uppercase tracking-wide text-amber font-medium mb-3">Sources</h4>
      <ol className="flex flex-col gap-2.5 list-decimal pl-5 marker:text-charcoal-soft marker:text-[13px]">
        {list.map((s, i) => {
          const href = safeLink(s.url);
          return (
            <li key={i} className="text-[14px] text-charcoal-soft leading-relaxed pl-1 break-words">
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc"
                  className="text-charcoal underline underline-offset-4 decoration-amber/50 hover:text-amber inline-flex items-baseline gap-1.5">
                  {s.title}<ExternalLink size={12} className="flex-shrink-0 self-center" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : s.title}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
