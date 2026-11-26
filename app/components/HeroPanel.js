"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function countdown(closesOn, today) {
  const days = Math.round((Date.parse(closesOn) - Date.parse(today)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days`;
}

// The homepage's side panel: the next application deadlines and this week's challenge.
export default function HeroPanel({ challenge }) {
  const [deadlines, setDeadlines] = useState([]);
  const [total, setTotal] = useState(0);
  const today = todayString();

  useEffect(() => {
    supabase.from("guide_items").select("id, title, body, closes_on", { count: "exact" })
      .eq("section", "deadlines").gte("closes_on", todayString())
      .order("closes_on").order("title").limit(4)
      .then(({ data, count }) => {
        setDeadlines(data || []);
        setTotal(count || 0);
      });
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {deadlines.length > 0 && (
        <div className="card p-0 overflow-hidden shadow-xl shadow-charcoal/5">
          <div className="flex items-center justify-between px-5 py-3.5 bg-charcoal text-cream">
            <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-widest text-amber-light">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-light animate-pulse" /> Closing soon
            </span>
            <span className="text-[11.5px] text-cream/60">Applications</span>
          </div>
          <ul>
            {deadlines.map((d) => {
              const [, month, day] = d.closes_on.split("-").map(Number);
              return (
                <li key={d.id} className="border-b border-line">
                  <Link href="/guide#deadlines" className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-cream">
                    <span className="w-11 flex-shrink-0 text-center rounded-lg bg-cream-deep py-1">
                      <span className="block font-display font-semibold text-[17px] leading-none">{day}</span>
                      <span className="block text-[10px] uppercase tracking-wide text-charcoal-soft mt-0.5">
                        {new Date(2000, month - 1, 1).toLocaleDateString("en-GB", { month: "short" })}
                      </span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] font-semibold truncate">{d.title}</span>
                      <span className="block text-[12px] text-charcoal-soft truncate">{d.body}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-amber bg-amber/10 rounded-full px-2.5 py-1 flex-shrink-0">{countdown(d.closes_on, today)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/guide#deadlines" className="group flex items-center justify-between px-5 py-3 text-[13px] font-semibold text-amber">
            See all {total} deadlines <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      )}

      {challenge && (
        <Link href={`/challenges/${challenge.id}`} className="card card-clickable group block bg-cream border-none">
          <div className="text-[10.5px] font-mono uppercase tracking-widest text-amber font-medium">This week's challenge</div>
          <div className="font-display font-semibold text-[16px] leading-snug mt-2">{challenge.title}</div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold mt-3">
            Give your answer <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      )}
    </div>
  );
}
