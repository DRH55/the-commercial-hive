"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { CATEGORIES, categoryLabel } from "@/lib/data";
import { useAuth } from "../components/AuthProvider";
import ArticleCard from "../components/ArticleCard";
import Reveal from "../components/Reveal";

export default function NewsPage() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [filter, setFilter] = useState(null);

  useEffect(() => {
    supabase.from("articles").select("*, profiles(name, photo_url)").eq("status", "published")
      .order("published_at", { ascending: false })
      .then(({ data }) => setArticles(data || []));
  }, []);

  const filtered = filter ? articles.filter((a) => a.category_id === filter) : articles;

  return (
    <section className="max-w-[1120px] mx-auto px-6 py-16">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-2.5">Commercial News</div>
          <h1 className="text-[30px] max-w-[640px]">Commercial stories explained: not journalism, analysis.</h1>
        </div>
        <Link href={user ? "/news/submit" : "/login"} className="btn-primary"><Plus size={14} /> Submit an Article</Link>
      </div>

      <div className="flex gap-2 flex-wrap mt-5">
        <button className={`btn-ghost ${!filter ? "bg-charcoal text-cream border-charcoal" : ""}`} onClick={() => setFilter(null)}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`btn-ghost ${filter === c.id ? "bg-amber text-cream border-amber" : ""}`} onClick={() => setFilter(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-charcoal-soft mt-7">No published articles in this category yet.</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 mt-7">
          {filtered.map((a, n) => (
            <Reveal key={a.id} delay={(n % 3) * 100}><ArticleCard article={a} /></Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
