"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Trophy } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { CATEGORIES, categoryLabel } from "@/lib/data";
import Avatar from "../components/Avatar";
import Reveal from "../components/Reveal";

export default function ContributorsPage() {
  const [contributors, setContributors] = useState(null);
  const [areas, setAreas] = useState({}); // author id -> category id of each published article
  const [filter, setFilter] = useState(null);

  useEffect(() => {
    supabase.from("profiles")
      .select("id, name, photo_url, university, course, bio, goals, site_role, contributor_tier, streak, linkedin_url, created_at")
      .order("created_at").then(({ data }) => setContributors(data || []));
    supabase.from("articles").select("author_id, category_id").eq("status", "published").then(({ data }) => {
      const byAuthor = {};
      (data || []).forEach((a) => { (byAuthor[a.author_id] = byAuthor[a.author_id] || []).push(a.category_id); });
      setAreas(byAuthor);
    });
  }, []);

  const score = (c) => (areas[c.id]?.length || 0) * 5 + (c.streak || 0) * 2;
  const sorted = [...(contributors || [])].sort((a, b) => score(b) - score(a));
  const topIds = sorted.filter((c) => score(c) > 0).slice(0, 3).map((c) => c.id);
  const inUse = CATEGORIES.filter((cat) => Object.values(areas).some((list) => list.includes(cat.id)));
  const shown = filter ? sorted.filter((c) => (areas[c.id] || []).includes(filter)) : sorted;
  const chip = (active) => `btn-ghost ${active ? "bg-charcoal text-cream border-charcoal" : ""}`;

  return (
    <>
      <header className="border-b border-line bg-gradient-to-b from-cream/70 to-white">
        <div className="max-w-[1120px] mx-auto px-6 py-14">
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-3">Contributors</div>
          <h1 className="text-[clamp(28px,3.8vw,42px)] leading-tight max-w-[640px]">Public profiles. Published work. Real portfolios.</h1>
          <p className="mt-4 text-[16px] text-charcoal-soft max-w-[540px] leading-relaxed">
            The students and graduates who make up the Hive. Open a profile to see their work.
          </p>
        </div>
      </header>

      <section className="max-w-[1120px] mx-auto px-6 py-12">
        {inUse.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-10">
            <button className={chip(!filter)} onClick={() => setFilter(null)}>Everyone</button>
            {inUse.map((c) => (
              <button key={c.id} className={chip(filter === c.id)} onClick={() => setFilter(c.id)}>{c.label}</button>
            ))}
          </div>
        )}

        {contributors === null && <p className="text-charcoal-soft">Loading…</p>}

        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c, n) => {
            const written = areas[c.id] || [];
            const rank = topIds.indexOf(c.id);
            const subjects = [...new Set(written)];
            return (
              <Reveal key={c.id} delay={(n % 3) * 90}>
                <Link href={`/contributors/${c.id}`} className="card card-clickable group relative flex flex-col items-center text-center h-full px-7 pt-9 pb-6">
                  {rank > -1 && (
                    <span className="absolute top-4 right-4 inline-flex items-center gap-1 text-[11px] font-semibold text-amber bg-amber/10 rounded-full px-2.5 py-1">
                      <Trophy size={11} /> #{rank + 1}
                    </span>
                  )}
                  <Avatar photo={c.photo_url} name={c.name} size={92} />
                  <h2 className="text-[18px] mt-5 transition-colors group-hover:text-amber">{c.name}</h2>
                  <div className="text-[12.5px] font-semibold text-amber mt-1.5">{c.site_role === "editor" ? "Editor" : c.contributor_tier || "Member"}</div>
                  {c.university && <div className="text-[12.5px] text-charcoal-soft mt-1">{c.university}</div>}
                  {c.bio && <p className="text-[13.5px] text-charcoal-soft mt-4 leading-relaxed line-clamp-3">{c.bio}</p>}
                  {subjects.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap justify-center mt-4">
                      {subjects.slice(0, 3).map((id) => (
                        <span key={id} className="text-[11px] bg-cream-deep/70 rounded-full px-2.5 py-1">{categoryLabel(id)}</span>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto w-full pt-5">
                    <div className="flex items-center justify-between border-t border-line pt-4 text-[12.5px]">
                      <span className="text-charcoal-soft inline-flex items-center gap-3">
                        {written.length} {written.length === 1 ? "article" : "articles"}
                        {c.streak > 0 && <span className="inline-flex items-center gap-1 text-amber font-semibold"><Flame size={11} /> {c.streak}w</span>}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        View profile <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
    </>
  );
}
