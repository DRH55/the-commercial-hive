"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer, Share2, ArrowRight, Award, Flame, Linkedin, Check } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { categoryLabel, BADGES, EDITOR_BADGE, computeEarnedBadges, externalUrl } from "@/lib/data";
import Avatar from "../../components/Avatar";
import AnswerText from "../../components/AnswerText";

export default function ContributorProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [articles, setArticles] = useState([]);
  const [responses, setResponses] = useState([]);
  const [replies, setReplies] = useState([]);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.from("profiles")
      .select("id, name, photo_url, university, course, bio, goals, site_role, contributor_tier, streak, linkedin_url, created_at")
      .eq("id", id).single().then(({ data }) => { setProfile(data); setMissing(!data); });
    supabase.from("articles").select("*").eq("author_id", id).eq("status", "published")
      .order("published_at", { ascending: false }).then(({ data }) => setArticles(data || []));
    supabase.from("challenge_responses").select("*, challenges(category_id, title, question)").eq("user_id", id)
      .order("created_at", { ascending: false }).then(({ data }) =>
      setResponses((data || []).map((r) => ({ ...r, category_id: r.challenges?.category_id }))));
    supabase.from("discussion_replies").select("*").eq("author_id", id).then(({ data }) => setReplies(data || []));
  }, [id]);

  // Links such as /contributors/…#challenges arrive before the answers have loaded.
  useEffect(() => {
    if (profile && responses.length && window.location.hash === "#challenges") {
      document.getElementById("challenges")?.scrollIntoView();
    }
  }, [profile, responses]);

  if (missing) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-20 text-center">
        <h1 className="text-2xl font-semibold">This profile is no longer available</h1>
        <p className="text-charcoal-soft mt-3">The member may have deleted their profile, or the link may be wrong.</p>
        <Link href="/contributors" className="btn-primary inline-flex mt-5">Browse contributors</Link>
      </div>
    );
  }

  if (!profile) return <div className="max-w-[700px] mx-auto px-6 py-16 text-charcoal-soft">Loading…</div>;

  const isEditor = profile.site_role === "editor";
  const earned = computeEarnedBadges({ articles, responses, replies, contributorTier: profile.contributor_tier, siteRole: profile.site_role });
  const allBadges = isEditor ? [EDITOR_BADGE, ...BADGES] : BADGES;
  // Earned badges first, so the page leads with what they've done.
  const badges = [...allBadges].sort((a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)));
  const subjects = [...new Set(articles.map((a) => a.category_id))];
  const studying = [profile.course, profile.university].filter(Boolean).join(" · ");
  // Only counts worth showing: a row of zeros helps nobody.
  const stats = [
    { one: "Published article", many: "Published articles", value: articles.length },
    { one: "Practice area", many: "Practice areas", value: subjects.length },
    { one: "Challenge answered", many: "Challenges answered", value: responses.length, href: "#challenges" },
    { one: "Discussion reply", many: "Discussion replies", value: replies.length },
    { one: "Badge earned", many: "Badges earned", value: earned.size },
  ].filter((s) => s.value > 0);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <section className="max-w-[1040px] mx-auto px-5 sm:px-6 py-10 print:py-4">
      <div className="flex justify-between items-center flex-wrap gap-3 print:hidden">
        <Link href="/contributors" className="text-sm font-semibold text-charcoal-soft hover:text-charcoal">&larr; All contributors</Link>
        <div className="flex gap-2">
          <button className="btn-ghost inline-flex items-center gap-1.5" onClick={() => window.print()}><Printer size={13} /> Save as PDF</button>
          <button className="btn-ghost inline-flex items-center gap-1.5" onClick={copyLink}>
            {copied ? <Check size={13} /> : <Share2 size={13} />} {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden mt-5">
        <div className="h-28 sm:h-36 print:hidden" style={{ background: "linear-gradient(120deg, #211D1A 0%, #46382A 55%, #C6752B 100%)" }} />
        <div className="px-6 sm:px-10 pb-8">
          <div className="-mt-14 print:mt-4">
            <div className="hex bg-white p-1.5 inline-block"><Avatar photo={profile.photo_url} name={profile.name} size={112} /></div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5 mt-4">
            <div className="min-w-0">
              <h1 className="text-[clamp(28px,4vw,36px)] leading-tight">{profile.name}</h1>
              <div className="flex items-center gap-2 flex-wrap mt-3">
                <span className="text-[12.5px] font-semibold text-amber bg-amber/10 rounded-full px-3 py-1">{isEditor ? "Editor" : profile.contributor_tier || "Member"}</span>
                {profile.streak > 0 && (
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-amber bg-amber/10 rounded-full px-3 py-1"><Flame size={12} /> {profile.streak}-week streak</span>
                )}
              </div>
              {studying && <p className="text-[14.5px] text-charcoal-soft mt-3">{studying}</p>}
            </div>
            {profile.linkedin_url && (
              <a href={externalUrl(profile.linkedin_url)} target="_blank" rel="noopener noreferrer"
                className="self-start flex-shrink-0 inline-flex items-center gap-2 rounded-full bg-[#0A66C2] text-white px-5 py-2.5 text-[13px] font-semibold transition hover:brightness-110 print:hidden">
                <Linkedin size={15} /> View LinkedIn
              </a>
            )}
          </div>

          {stats.length > 0 && (
            <div className="flex flex-wrap gap-x-10 gap-y-5 mt-7 pt-6 border-t border-line">
              {stats.map((s) => {
                const Stat = s.href ? "a" : "div";
                return (
                  <Stat key={s.many} href={s.href} className={s.href ? "group" : undefined}>
                    <div className={`font-display font-semibold text-[26px] leading-none ${s.href ? "text-amber" : ""}`}>{s.value}</div>
                    <div className={`text-[12px] text-charcoal-soft mt-1.5 ${s.href ? "underline underline-offset-4 decoration-amber/50 group-hover:text-amber print:no-underline" : ""}`}>
                      {s.value === 1 ? s.one : s.many}
                    </div>
                  </Stat>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-7 mt-7 items-start">
        <div className="flex flex-col gap-7 min-w-0">
          {(profile.bio || profile.goals) && (
            <div className="card p-7 sm:p-9 flex flex-col gap-8">
              {profile.bio && (
                <div>
                  <h2 className="text-[19px]">About</h2>
                  <p className="text-[15px] text-charcoal-soft leading-[1.8] mt-3 whitespace-pre-line break-words">{profile.bio}</p>
                </div>
              )}
              {profile.goals && (
                <div>
                  <h2 className="text-[19px]">Working toward</h2>
                  <p className="text-[15px] text-charcoal-soft leading-[1.8] mt-3 whitespace-pre-line break-words">{profile.goals}</p>
                </div>
              )}
            </div>
          )}

          <div className="card p-7 sm:p-9">
            <h2 className="text-[19px]">Published work</h2>
            {articles.length === 0 ? (
              <p className="text-[14px] text-charcoal-soft mt-3">No published pieces yet.</p>
            ) : (
              <div className="mt-2">
                {articles.map((a) => (
                  <Link key={a.id} href={`/news/${a.slug}`} className="group flex gap-5 items-start py-6 border-b border-line last:border-0 last:pb-0">
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] text-charcoal-soft">
                        <span className="font-semibold text-amber">{categoryLabel(a.category_id)}</span>
                        {" · "}{new Date(a.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                      </div>
                      <h3 className="text-[17px] leading-snug mt-2 transition-colors group-hover:text-amber">{a.title}</h3>
                      <p className="text-[13.5px] text-charcoal-soft leading-relaxed mt-2 line-clamp-2">{a.excerpt}</p>
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold mt-3 print:hidden">
                        Read article <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                    {a.image_url && <img src={a.image_url} alt="" loading="lazy" className="hidden sm:block w-36 aspect-video object-cover rounded-lg flex-shrink-0" />}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {responses.length > 0 && (
            <div id="challenges" className="card p-7 sm:p-9 scroll-mt-24">
              <h2 className="text-[19px]">Challenge answers</h2>
              <div className="mt-2">
                {responses.map((r) => (
                  <div key={r.id} className="py-6 border-b border-line last:border-0 last:pb-0">
                    <div className="text-[12px] text-charcoal-soft">
                      {r.category_id && <><span className="font-semibold text-amber">{categoryLabel(r.category_id)}</span>{" · "}</>}
                      {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </div>
                    <h3 className="text-[17px] leading-snug mt-2">
                      <Link href={`/challenges/${r.challenge_id}`} className="hover:text-amber">{r.challenges?.title}</Link>
                    </h3>
                    {r.challenges?.question && <p className="text-[13.5px] text-charcoal-soft leading-relaxed mt-2">{r.challenges.question}</p>}
                    <div className="mt-3 pl-4 border-l-2 border-amber/40"><AnswerText text={r.response} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-7">
          {subjects.length > 0 && (
            <div className="card p-6">
              <h2 className="text-[16px]">Writes about</h2>
              <div className="flex gap-2 flex-wrap mt-4">
                {subjects.map((s) => <span key={s} className="text-[12.5px] bg-cream-deep/70 rounded-full px-3 py-1.5">{categoryLabel(s)}</span>)}
              </div>
            </div>
          )}

          <div className="card p-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[16px]">Badges</h2>
              <Link href="/badges" className="text-amber text-[12px] font-semibold print:hidden">How they work</Link>
            </div>
            <ul className="flex flex-col gap-4 mt-5">
              {badges.map((b) => {
                const isEarned = earned.has(b.id);
                return (
                  <li key={b.id} className={`flex gap-3 items-center ${isEarned ? "" : "opacity-40 print:hidden"}`}>
                    <div className="hex w-9 h-9 flex items-center justify-center flex-shrink-0" style={{ background: isEarned ? "#C6752B" : "rgba(33,29,26,0.11)" }}>
                      <Award size={16} color={isEarned ? "#FAF5EA" : "#4A423A"} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold">{b.name}{!isEarned && <span className="sr-only"> (not yet earned)</span>}</div>
                      <div className="text-[11.5px] text-charcoal-soft leading-snug">{b.desc}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
