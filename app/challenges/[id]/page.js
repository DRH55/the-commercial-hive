"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Send, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "../../components/AuthProvider";
import Avatar from "../../components/Avatar";
import AnswerText from "../../components/AnswerText";

export default function ChallengeDetailPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const router = useRouter();
  const [challenge, setChallenge] = useState(null);
  const [answers, setAnswers] = useState(null);
  const [answer, setAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.from("challenges").select("*").eq("id", id).single().then(({ data }) => setChallenge(data));
  }, [id]);

  const loadAnswers = useCallback(async () => {
    const { data } = await supabase.from("challenge_responses")
      .select("id, user_id, response, created_at, profiles(name, photo_url)")
      .eq("challenge_id", id).order("created_at", { ascending: false });
    setAnswers(data || []);
  }, [id]);

  useEffect(() => { loadAnswers(); }, [loadAnswers]);

  async function submitResponse() {
    if (!answer.trim() || sending) return;
    if (!user) { router.push("/login"); return; }
    setSending(true);
    setError("");
    const { error: failed } = await supabase.from("challenge_responses").insert({ challenge_id: id, user_id: user.id, response: answer.trim() });
    setSending(false);
    if (failed) { setError("Your response didn't save. Your text is still here, so please try again."); return; }
    setSubmitted(true);
    setAnswer("");
    loadAnswers();
  }

  async function removeAnswer(a) {
    if (!confirm(`Remove this answer by ${a.profiles?.name || "this member"}? This can't be undone.`)) return;
    const { data, error: failed } = await supabase.from("challenge_responses").delete().eq("id", a.id).select("id");
    if (failed || !data?.length) { alert("That answer couldn't be removed. Please try again."); return; }
    loadAnswers();
  }

  if (!challenge) return <div className="max-w-[700px] mx-auto px-6 py-16 text-charcoal-soft">Loading…</div>;

  return (
    <section className="max-w-[1120px] mx-auto px-6 py-16">
      <Link href="/challenges" className="text-sm font-semibold text-charcoal-soft">&larr; Back to Challenges</Link>
      <span className="text-[10.5px] font-mono uppercase tracking-wide bg-gold/15 text-gold px-2.5 py-1 rounded inline-block mt-4">{challenge.difficulty}</span>
      <h1 className="text-[clamp(26px,4vw,38px)] max-w-[760px] leading-tight mt-3.5">{challenge.title}</h1>

      <div className="card mt-5 max-w-[680px]">
        <h4 className="text-[11px] font-mono uppercase tracking-wide text-amber font-medium mb-2">Scenario</h4>
        <p className="text-[14.5px] text-charcoal-soft">{challenge.scenario}</p>
      </div>
      <div className="card mt-4 max-w-[680px]">
        <h4 className="text-[11px] font-mono uppercase tracking-wide text-amber font-medium mb-2">Question</h4>
        <p className="text-[14.5px] text-charcoal-soft">{challenge.question}</p>
      </div>

      <div className="mt-6 max-w-[640px]">
        {submitted ? (
          <div className="card bg-cream-deep border-none">Your response was added to your portfolio. You can see it below.</div>
        ) : (
          <>
            <label htmlFor="response" className="text-xs font-semibold text-charcoal-soft block mb-1.5">Your response</label>
            <textarea id="response" className="field-input" rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)}
              placeholder="Set out your commercial reasoning, step by step..." />
            <p className="text-[12.5px] text-charcoal-soft mt-2">Your answer is public. It appears on this page and on your profile with your name.</p>
            {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
            <button className="btn-primary mt-3.5" onClick={submitResponse} disabled={sending}>
              <Send size={14} /> {sending ? "Submitting…" : "Submit to my portfolio"}
            </button>
          </>
        )}
      </div>

      {answers && (
        <div id="answers" className="mt-12 pt-9 border-t border-line max-w-[680px] scroll-mt-24">
          <h2 className="text-[22px]">Answers from the Hive{answers.length > 0 && ` (${answers.length})`}</h2>
          {answers.length === 0 ? (
            <p className="text-[14px] text-charcoal-soft mt-3">No one has answered this yet. Yours could be the first.</p>
          ) : (
            <ul className="flex flex-col gap-5 mt-5">
              {answers.map((a) => (
                <li key={a.id} className="card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/contributors/${a.user_id}`} className="group flex items-center gap-3 min-w-0">
                      <Avatar photo={a.profiles?.photo_url} name={a.profiles?.name} size={38} />
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold truncate group-hover:text-amber">{a.profiles?.name}</div>
                        <div className="text-[12px] text-charcoal-soft">{new Date(a.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</div>
                      </div>
                    </Link>
                    {profile?.site_role === "editor" && (
                      <button className="btn-ghost text-xs inline-flex items-center gap-1.5 text-red-600 border-red-300 flex-shrink-0" onClick={() => removeAnswer(a)}>
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>
                  <div className="mt-4"><AnswerText text={a.response} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
