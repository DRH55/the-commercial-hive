"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, Share2, Award, Trash2, Camera, Check, Eye, Lock, ShieldCheck, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { PHOTO_BUCKET, cleanProfilePhoto } from "@/lib/articlePhoto";
import { BADGES, EDITOR_BADGE, computeEarnedBadges, externalUrl } from "@/lib/data";
import { useAuth } from "../components/AuthProvider";
import Avatar from "../components/Avatar";

export default function ProfilePage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [form, setForm] = useState(null);
  const [activity, setActivity] = useState({ articles: [], responses: [], replies: [], applications: [] });
  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!profile) return;
    setForm((f) => (f && f.id === profile.id ? { ...f, photo_url: profile.photo_url } : profile));
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    supabase.from("articles").select("*").eq("author_id", user.id).then(({ data }) => setActivity((a) => ({ ...a, articles: data || [] })));
    supabase.from("challenge_responses").select("*, challenges(category_id, title)").eq("user_id", user.id).then(({ data }) =>
      setActivity((a) => ({ ...a, responses: (data || []).map((r) => ({ ...r, category_id: r.challenges?.category_id })) })));
    supabase.from("discussion_replies").select("*").eq("author_id", user.id).then(({ data }) => setActivity((a) => ({ ...a, replies: data || [] })));
    supabase.from("applications").select("*").eq("user_id", user.id).then(({ data }) => setActivity((a) => ({ ...a, applications: data || [] })));
  }, [user]);

  async function saveField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaveMessage("");
  }

  async function handleSave() {
    setSaveMessage("");
    if (!form.name?.trim()) {
      setSaveFailed(true);
      setSaveMessage("Please add your name before saving.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      name: form.name, bio: form.bio, goals: form.goals, university: form.university, course: form.course, linkedin_url: externalUrl(form.linkedin_url),
    }).eq("id", user.id);
    setSaving(false);
    setSaveFailed(!!error);
    setSaveMessage(error ? "That didn't save. Please try again." : "Saved");
    if (!error) refreshProfile();
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setPhotoError("");
    let cleaned;
    try {
      cleaned = await cleanProfilePhoto(file);
    } catch {
      setPhotoError("We couldn't open that file. Please choose a JPG or PNG.");
      return;
    }
    const path = `${user.id}/${Date.now()}.jpg`;
    const { error } = await supabase.storage.from("avatars").upload(path, cleaned, { contentType: "image/jpeg" });
    if (!error) {
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("profiles").update({ photo_url: data.publicUrl }).eq("id", user.id);
      refreshProfile();
    } else {
      setPhotoError("Something went wrong uploading that photo. Please try again.");
    }
  }

  function cancelDelete() {
    setDeleteOpen(false);
    setDeleteConfirm("");
    setDeleteError("");
  }

  async function handleDeleteProfile() {
    setDeleting(true);
    setDeleteError("");

    // The database also refuses this, but check first so we don't remove their
    // photo and then fail.
    if (profile?.site_role === "editor") {
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("site_role", "editor");
      if ((count || 0) <= 1) {
        setDeleteError("You are the only editor. Make another member an editor before deleting your profile.");
        setDeleting(false);
        return;
      }
    }

    // Supabase doesn't clear storage when a user is deleted, so remove their photos first.
    for (const bucket of ["avatars", PHOTO_BUCKET]) {
      const { data: files, error: listError } = await supabase.storage.from(bucket).list(user.id, { limit: 1000 });
      const paths = (files || []).map((f) => `${user.id}/${f.name}`);
      const { data: removed, error: removeError } = paths.length
        ? await supabase.storage.from(bucket).remove(paths)
        : { data: [], error: null };
      if (listError || removeError || (removed?.length || 0) < paths.length) {
        setDeleteError("We couldn't remove your photos, so your profile has not been deleted. Please try again.");
        setDeleting(false);
        return;
      }
    }

    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setDeleteError(error.message);
      setDeleting(false);
      return;
    }

    await supabase.auth.signOut();
    window.location.href = "/";
  }

  if (loading) return <div className="max-w-[700px] mx-auto px-6 py-16 text-charcoal-soft">Loading…</div>;

  if (!user) {
    return (
      <section className="max-w-[700px] mx-auto px-6 py-16">
        <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-2.5">My Hive</div>
        <h1 className="text-[30px]">Your portfolio</h1>
        <p className="mt-2.5 text-charcoal-soft max-w-[560px]">Sign in or create a profile to start building a portfolio you can show employers.</p>
        <Link href="/signup" className="btn-primary mt-4 inline-flex"><LogIn size={14} /> Create your profile</Link>
      </section>
    );
  }

  if (!form) return null;
  const isEditor = profile.site_role === "editor";
  const earned = computeEarnedBadges({ ...activity, contributorTier: profile.contributor_tier, siteRole: profile.site_role });
  const allBadges = isEditor ? [EDITOR_BADGE, ...BADGES] : BADGES;
  const badges = [...allBadges].sort((a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)));
  const published = activity.articles.filter((a) => a.status === "published").length;
  const hasCertificate = profile.contributor_tier === "Monthly Contributor" || profile.contributor_tier === "Weekly Contributor";

  const statusLabel = { published: "Published", rejected: "Not published", pending: "Pending review" };
  const history = [
    ...activity.articles.map((a) => ({ label: statusLabel[a.status] || a.status, title: a.title, href: `/news/${a.slug}`, when: a.created_at })),
    ...activity.responses.map((r) => ({ label: "Challenge", title: r.challenges?.title || "Submitted a response", href: `/contributors/${user.id}#challenges`, when: r.created_at })),
    ...activity.replies.map((r) => ({ label: "Discussion", title: r.body, href: "/discussions", when: r.created_at })),
  ].sort((a, b) => String(b.when).localeCompare(String(a.when)));

  function copyLink() {
    navigator.clipboard?.writeText(`${window.location.origin}/contributors/${user.id}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <section className="max-w-[1040px] mx-auto px-5 sm:px-6 py-10">
      <div className="card p-0 overflow-hidden">
        <div className="h-24 sm:h-28" style={{ background: "linear-gradient(120deg, #211D1A 0%, #46382A 55%, #C6752B 100%)" }} />
        <div className="px-6 sm:px-10 pb-8">
          <div className="-mt-14 flex items-end gap-3">
            <div className="hex bg-white p-1.5 inline-block"><Avatar photo={form.photo_url} name={form.name} size={112} /></div>
            <label className="btn-ghost bg-white cursor-pointer inline-flex items-center gap-1.5 mb-1 focus-within:border-amber">
              <Camera size={14} /> {form.photo_url ? "Change photo" : "Add photo"}
              <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoUpload} />
            </label>
          </div>
          {photoError && <p className="text-xs text-red-600 mt-2">{photoError}</p>}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5 mt-4">
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-2">My Hive</div>
              <h1 className="text-[clamp(26px,3.6vw,34px)] leading-tight break-words">{profile.name}</h1>
              <span className="inline-block text-[12.5px] font-semibold text-amber bg-amber/10 rounded-full px-3 py-1 mt-3">{isEditor ? "Editor" : profile.contributor_tier || "Member"}</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Link href={`/contributors/${user.id}`} className="btn-primary"><Eye size={14} /> View public profile</Link>
              <button className="btn-ghost inline-flex items-center gap-1.5" onClick={copyLink}>
                {copied ? <Check size={13} /> : <Share2 size={13} />} {copied ? "Link copied" : "Copy link"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-7 mt-7 items-start">
        <div className="flex flex-col gap-7 min-w-0">
          <div className="card p-7 sm:p-9">
            <h2 className="text-[19px]">Your details</h2>
            <p className="text-[13.5px] text-charcoal-soft mt-1.5">This is what recruiters and other members see. Keep it current.</p>

            <div className="flex flex-col gap-6 mt-7">
              <ProfileField label="Name">
                <input className="field-input" value={form.name} onChange={(e) => saveField("name", e.target.value)} />
              </ProfileField>
              <div className="grid sm:grid-cols-2 gap-6">
                <ProfileField label="University">
                  <input className="field-input" value={form.university || ""} onChange={(e) => saveField("university", e.target.value)} />
                </ProfileField>
                <ProfileField label="Studying">
                  <input className="field-input" value={form.course || ""} onChange={(e) => saveField("course", e.target.value)} />
                </ProfileField>
              </div>
              <ProfileField label="About you">
                <textarea className="field-input leading-relaxed" rows={7} value={form.bio || ""} onChange={(e) => saveField("bio", e.target.value)} />
              </ProfileField>
              <ProfileField label="What are you working toward?">
                <textarea className="field-input leading-relaxed" rows={3} value={form.goals || ""} onChange={(e) => saveField("goals", e.target.value)} />
              </ProfileField>
              <ProfileField label="LinkedIn profile link">
                <input className="field-input" placeholder="https://www.linkedin.com/in/yourname" value={form.linkedin_url || ""} onChange={(e) => saveField("linkedin_url", e.target.value)} />
              </ProfileField>
            </div>

            <div className="flex items-center gap-4 flex-wrap mt-8">
              <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
              <span role="status" className={`text-[13px] font-semibold inline-flex items-center gap-1.5 ${saveFailed ? "text-red-600" : "text-green-700"}`}>
                {saveMessage && !saveFailed && <Check size={14} />}{saveMessage}
              </span>
            </div>
          </div>

          <div className="card p-7 sm:p-9">
            <h2 className="text-[19px]">Your activity</h2>
            {history.length === 0 ? (
              <div className="mt-4">
                <p className="text-[14px] text-charcoal-soft">Nothing yet. Your articles, challenge answers and replies will appear here.</p>
                <div className="flex gap-2 flex-wrap mt-4">
                  <Link href="/news/submit" className="btn-primary">Submit an article</Link>
                  <Link href="/challenges" className="btn-ghost">Try a challenge</Link>
                </div>
              </div>
            ) : (
              <ul className="mt-3">
                {history.map((item, i) => {
                  const content = (
                    <>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-semibold leading-snug line-clamp-2 group-hover:text-amber">{item.title}</div>
                        <div className="text-[12px] text-charcoal-soft mt-1">
                          <span className="font-semibold text-amber">{item.label}</span>
                          {item.when && ` · ${new Date(item.when).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`}
                        </div>
                      </div>
                      {item.href && <ArrowRight size={14} className="text-charcoal-soft flex-shrink-0" />}
                    </>
                  );
                  return (
                    <li key={i} className="border-b border-line last:border-0">
                      {item.href
                        ? <Link href={item.href} className="group flex items-center gap-4 py-4">{content}</Link>
                        : <div className="flex items-center gap-4 py-4">{content}</div>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-7">
          {isEditor && (
            <Link href="/review" className="card card-clickable p-6 flex gap-3 items-center">
              <ShieldCheck size={20} className="text-amber flex-shrink-0" />
              <div>
                <div className="text-[14px] font-semibold">You're an Editor</div>
                <div className="text-[12px] text-charcoal-soft">Open the Review Queue</div>
              </div>
            </Link>
          )}

          {hasCertificate ? (
            <Link href="/certificate" className="card card-clickable p-6 bg-cream border-amber/40">
              <Award size={24} className="text-amber" />
              <div className="font-display font-semibold text-[16px] mt-3">Your certificate is ready</div>
              <div className="text-[12.5px] text-charcoal-soft mt-1.5">Download your personalised {profile.contributor_tier} certificate.</div>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold mt-3">Open certificate <ArrowRight size={13} /></span>
            </Link>
          ) : (
            <div className="card p-6">
              <Lock size={20} className="text-charcoal-soft" />
              <div className="font-display font-semibold text-[16px] mt-3">Certificate</div>
              <div className="text-[12.5px] text-charcoal-soft mt-1.5">Unlocks with 3 published articles. You have {published}.</div>
              <div className="h-2 rounded-full bg-cream-deep mt-3 overflow-hidden" aria-hidden="true">
                <div className="h-full bg-amber rounded-full" style={{ width: `${Math.min(100, (published / 3) * 100)}%` }} />
              </div>
            </div>
          )}

          <div className="card p-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[16px]">Badges</h2>
              <Link href="/badges" className="text-amber text-[12px] font-semibold">How they work</Link>
            </div>
            <ul className="flex flex-col gap-4 mt-5">
              {badges.map((b) => {
                const isEarned = earned.has(b.id);
                return (
                  <li key={b.id} className={`flex gap-3 items-center ${isEarned ? "" : "opacity-40"}`}>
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

      <button className="btn-ghost mt-10" onClick={() => supabase.auth.signOut()}>Sign out</button>

      <div className="mt-12 pt-8 border-t border-line">
        <div className="text-[11px] font-mono uppercase tracking-widest text-red-600 font-medium">Delete profile</div>
        {!deleteOpen ? (
          <>
            <p className="text-[13.5px] text-charcoal-soft mt-2 max-w-[560px]">
              Permanently remove your profile and everything you've added to The Commercial Hive.
            </p>
            <button className="btn-ghost mt-3 inline-flex items-center gap-1.5 text-red-600 border-red-300" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={13} /> Delete my profile
            </button>
          </>
        ) : (
          <div className="card mt-3 max-w-[560px] border-red-300">
            <h3 className="text-[17px] font-semibold">Delete your profile permanently?</h3>
            <p className="text-[13.5px] text-charcoal-soft mt-2">This will remove:</p>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-1 text-[13.5px] text-charcoal-soft">
              <li>Your profile, photo and login</li>
              <li>Every article you've published or submitted, which will disappear from the site</li>
              <li>Discussions you started, including other people's replies in them, and your own replies</li>
              <li>Your challenge responses, likes and badges, plus any contributor tier or certificate</li>
            </ul>
            <p className="text-[13.5px] font-semibold mt-3">This can't be undone.</p>

            <label className="text-xs font-semibold text-charcoal-soft block mt-4 mb-1.5">Type DELETE to confirm</label>
            <input className="field-input" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} autoComplete="off" />

            {deleteError && <p className="text-sm text-red-600 mt-3">{deleteError}</p>}

            <div className="flex gap-2 mt-4">
              <button
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-[18px] py-[9px] text-[13px] font-semibold text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={deleteConfirm !== "DELETE" || deleting}
                onClick={handleDeleteProfile}
              >
                {deleting ? "Deleting…" : "Delete permanently"}
              </button>
              <button className="btn-ghost" onClick={cancelDelete} disabled={deleting}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ProfileField({ label, children }) {
  return (
    <label className="block">
      <span className="text-[12.5px] font-semibold text-charcoal-soft block mb-2">{label}</span>
      {children}
    </label>
  );
}
