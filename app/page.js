"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import Avatar from "./components/Avatar";
import HexagonDecoration from "./components/HexagonDecoration";
import HiveBuzz from "./components/HiveBuzz";
import ArticleCard from "./components/ArticleCard";
import HeroPanel from "./components/HeroPanel";
import Reveal from "./components/Reveal";
import { useAuth } from "./components/AuthProvider";

export default function HomePage() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [challenge, setChallenge] = useState(null);
  const [contributors, setContributors] = useState([]);

  useEffect(() => {
    supabase.from("articles").select("*, profiles(name, photo_url)").eq("status", "published")
      .order("published_at", { ascending: false }).limit(3)
      .then(({ data }) => setArticles(data || []));

    supabase.from("challenges").select("*").order("created_at").limit(1)
      .then(({ data }) => setChallenge(data?.[0] || null));

    supabase.from("profiles").select("id, name, photo_url, contributor_tier, streak").order("created_at").limit(3)
      .then(({ data }) => setContributors(data || []));
  }, []);

  return (
    <>
      <header className="border-b border-line relative overflow-hidden bg-gradient-to-b from-cream/70 to-white">
        <HexagonDecoration />
        <div className="max-w-[1120px] mx-auto px-6 py-14 lg:py-16 relative z-[1] grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-center">
          <div className="animate-fade-in">
            <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-3">The Commercial Hive</div>
            <h1 className="text-[clamp(34px,4.6vw,54px)] leading-[1.07] font-semibold">
              Where future commercial lawyers <span className="text-amber">develop</span> commercial judgement.
            </h1>
            <p className="mt-5 text-[17px] text-charcoal-soft max-w-[520px] leading-relaxed">
              Not another publication. A platform where members contribute commercial analysis,
              take on real scenarios, and build a portfolio they can actually show employers.
            </p>
            <div className="mt-8 flex gap-3 flex-wrap">
              <Link href="/challenges" className="btn-primary">Try a Commercial Challenge <ArrowRight size={14} /></Link>
              <Link href="/news" className="btn-ghost">Read the latest breakdowns</Link>
            </div>
          </div>
          <HeroPanel challenge={challenge} />
        </div>
      </header>

      <HiveBuzz />

      <section className="max-w-[1120px] mx-auto px-6 py-16">
        <div className="flex items-end justify-between mb-8 gap-4 flex-wrap">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-2.5">Latest</div>
            <h2 className="text-[26px]">Commercial breakdowns</h2>
          </div>
          <Link href="/news" className="text-amber text-sm font-semibold flex items-center gap-1">View all <ChevronRight size={14} /></Link>
        </div>

        {articles.length === 0 ? (
          <div className="card empty-state text-center py-12 text-charcoal-soft">
            No published articles yet. Once you approve one in the Review Queue, it'll show up here.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a, n) => (
              <Reveal key={a.id} delay={n * 100}><ArticleCard article={a} /></Reveal>
            ))}
          </div>
        )}
      </section>

      {contributors.length > 0 && (
        <section className="max-w-[1120px] mx-auto px-6 pb-16">
          <Reveal>
            <div className="flex items-end justify-between mb-5 gap-4 flex-wrap">
              <h2 className="text-[22px]">Featured contributors</h2>
              <Link href="/contributors" className="text-amber text-sm font-semibold flex items-center gap-1">Meet everyone <ChevronRight size={14} /></Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {contributors.map((c) => (
                <Link key={c.id} href={`/contributors/${c.id}`} className="card card-clickable flex gap-3 items-center p-4">
                  <Avatar photo={c.photo_url} name={c.name} size={46} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold truncate">{c.name}</div>
                    <div className="text-xs text-amber">{c.contributor_tier || "Member"}</div>
                  </div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      <section className="max-w-[1120px] mx-auto px-6 pb-20">
        <Reveal>
        <div className="card bg-charcoal text-cream text-center py-12 px-8 flex flex-col items-center border-none">
          <Sparkles size={22} className="text-amber-light mx-auto" />
          <h3 className="text-2xl mt-3.5 text-cream">Ready to build your commercial portfolio?</h3>
          <p className="text-cream/70 mt-2.5 max-w-[480px] mx-auto">Open to law, SQE, LPC and GDL students at any stage. Just create a profile and submit your first piece.</p>
          <button className="btn-primary mt-5 bg-amber inline-flex" onClick={() => window.location.href = user ? "/news/submit" : "/signup"}>Submit an Article</button>
          <Link href="/badges" className="text-cream/60 text-[12.5px] mt-4 inline-block hover:text-cream">See how contributor badges work →</Link>
        </div>
        </Reveal>
      </section>
    </>
  );
}
