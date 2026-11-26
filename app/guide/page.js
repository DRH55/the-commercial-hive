"use client";
import { useEffect, useState } from "react";
import { CalendarClock, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "../components/AuthProvider";

const SECTIONS = [
  {
    id: "notes", label: "Notes", add: "Add a note",
    intro: "Short study notes shared through the Hive. Use them as a starting point and check them against current law.",
    empty: "No notes yet. Check back soon.",
  },
  {
    id: "sqe", label: "SQE Advice", add: "Add SQE advice",
    intro: "Practical pointers on preparing for the SQE. This is not official advice.",
    empty: "No SQE advice yet. Check back soon.",
  },
  {
    id: "tips", label: "Student Tips", add: "Add a tip",
    intro: "What has helped other students with study, applications and interviews.",
    empty: "No tips yet. Check back soon.",
  },
  {
    id: "deadlines", label: "Application Deadlines", add: "Add a deadline",
    intro: "Dates can change without notice. Always confirm on the firm's own page before you rely on one.",
    empty: "No upcoming deadlines listed yet. Check back soon.",
  },
];

const BLANK = { title: "", body: "", link_url: "", closes_on: "", checked_on: "" };

// Dates are plain calendar days (YYYY-MM-DD), compared in the reader's own time zone.
function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function formatDay(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

export default function GuidePage() {
  const { profile } = useAuth();
  const isEditor = profile?.site_role === "editor";
  const [section, setSection] = useState("notes");
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [form, setForm] = useState(null); // null when closed; has an id when editing
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data, error: fetchError } = await supabase.from("guide_items").select("*").order("created_at", { ascending: false });
    setLoadError(!!fetchError);
    setItems(data || []);
  }

  useEffect(() => {
    const fromLink = window.location.hash.slice(1);
    if (SECTIONS.some((s) => s.id === fromLink)) setSection(fromLink);
    load();
  }, []);

  function choose(id) {
    setSection(id);
    setForm(null);
    setError("");
    window.history.replaceState(null, "", `#${id}`);
  }

  function openForm(item) {
    setError("");
    setForm(item
      ? { ...BLANK, ...Object.fromEntries(Object.entries(item).map(([k, v]) => [k, v ?? ""])) }
      : { ...BLANK, checked_on: section === "deadlines" ? todayString() : "" });
  }

  async function save(e) {
    e.preventDefault();
    const isDeadline = section === "deadlines";
    const title = form.title.trim();
    const body = form.body.trim();
    let link = form.link_url.trim();
    if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
    if (!title) return setError("Please add a title.");
    if (!isDeadline && !body) return setError("Please write something in the text box.");
    if (isDeadline && (!form.closes_on || !link || !form.checked_on)) {
      return setError("A deadline needs a closing date, a link to the official page and the date you checked it.");
    }
    const row = {
      section,
      title,
      body: body || null,
      link_url: link || null,
      closes_on: isDeadline ? form.closes_on : null,
      checked_on: isDeadline ? form.checked_on : null,
    };
    setSaving(true);
    setError("");
    const { error: saveError } = form.id
      ? await supabase.from("guide_items").update(row).eq("id", form.id)
      : await supabase.from("guide_items").insert(row);
    setSaving(false);
    if (saveError) return setError("That didn't save. Please check the details and try again.");
    setForm(null);
    load();
  }

  async function remove(item) {
    if (!confirm(`Permanently delete "${item.title}"?`)) return;
    const { error: removeError } = await supabase.from("guide_items").delete().eq("id", item.id);
    if (removeError) return alert("That couldn't be deleted. Please try again.");
    load();
  }

  async function markChecked(item) {
    const { error: checkError } = await supabase.from("guide_items").update({ checked_on: todayString() }).eq("id", item.id);
    if (checkError) return alert("That didn't save. Please try again.");
    load();
  }

  const current = SECTIONS.find((s) => s.id === section);
  const today = todayString();
  const inSection = (items || []).filter((i) => i.section === section);
  const isDeadlines = section === "deadlines";
  const byClosing = (a, b) => a.closes_on.localeCompare(b.closes_on);
  const shown = isDeadlines ? inSection.filter((i) => i.closes_on >= today).sort(byClosing) : inSection;
  const passed = isDeadlines && isEditor ? inSection.filter((i) => i.closes_on < today).sort(byClosing) : [];

  function renderItem(item, isPassed) {
    const left = isDeadlines ? daysBetween(today, item.closes_on) : null;
    return (
      <article key={item.id} className="card">
        <div className="flex justify-between items-start gap-3">
          <h2 className="text-[17px] font-semibold leading-snug">{item.title}</h2>
          {isEditor && (
            <div className="flex gap-3 flex-shrink-0">
              <button className="text-charcoal-soft hover:text-charcoal" onClick={() => openForm(item)} aria-label={`Edit ${item.title}`}><Pencil size={15} /></button>
              <button className="text-charcoal-soft hover:text-red-600" onClick={() => remove(item)} aria-label={`Delete ${item.title}`}><Trash2 size={15} /></button>
            </div>
          )}
        </div>
        {isDeadlines && (
          <p className="flex items-center gap-1.5 flex-wrap text-[13.5px] font-semibold mt-2">
            <CalendarClock size={14} className="text-amber" />
            {isPassed ? "Closed" : "Closes"} {formatDay(item.closes_on)}
            {!isPassed && left <= 14 && (
              <span className="text-[10.5px] font-mono uppercase tracking-wide bg-amber/10 text-amber px-2 py-0.5 rounded">
                {left === 0 ? "Closes today" : left === 1 ? "1 day left" : `${left} days left`}
              </span>
            )}
          </p>
        )}
        {item.body && <p className="text-[13.5px] text-charcoal-soft mt-2 leading-relaxed whitespace-pre-line break-words">{item.body}</p>}
        {item.link_url && (
          <a href={item.link_url} target="_blank" rel="noopener noreferrer" className="text-amber text-[12.5px] font-semibold mt-3 inline-flex items-center gap-1">
            <ExternalLink size={12} /> {isDeadlines ? "Check on the official page" : "Read more"}
          </a>
        )}
        {isDeadlines && (
          <p className="text-[11.5px] text-charcoal-soft mt-2">
            Last checked {formatDay(item.checked_on)}
            {isEditor && !isPassed && item.checked_on !== today && (
              <>
                {daysBetween(item.checked_on, today) > 30 && <span className="text-red-600"> (over a month ago)</span>}
                {" · "}
                <button className="text-amber font-semibold" onClick={() => markChecked(item)}>I've checked it today</button>
              </>
            )}
          </p>
        )}
      </article>
    );
  }

  return (
    <section className="max-w-[860px] mx-auto px-6 py-16">
      <div className="text-[11px] font-mono uppercase tracking-widest text-amber font-medium mb-2.5">Student Guide</div>
      <h1 className="text-[30px] max-w-[640px]">Notes, advice and dates worth knowing.</h1>

      <div className="flex gap-2 flex-wrap mt-6">
        {SECTIONS.map((s) => (
          <button key={s.id} className={`btn-ghost ${section === s.id ? "bg-amber text-cream border-amber" : ""}`} aria-pressed={section === s.id} onClick={() => choose(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      <p className="mt-5 text-[13.5px] text-charcoal-soft max-w-[600px]">
        {current.intro}
        {section === "sqe" && (
          <> For the current rules and dates, see the <a href="https://sqe.sra.org.uk/" target="_blank" rel="noopener noreferrer" className="text-amber font-semibold">official SQE website</a>.</>
        )}
      </p>

      {isEditor && !form && (
        <button className="btn-primary mt-5" onClick={() => openForm(null)}><Plus size={14} /> {current.add}</button>
      )}

      {isEditor && form && (
        <form onSubmit={save} className="card mt-5 flex flex-col gap-3" noValidate>
          <label className="text-xs font-semibold text-charcoal-soft">
            {isDeadlines ? "Firm and programme" : "Title"}
            <input className="field-input mt-1.5" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          {isDeadlines && (
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-charcoal-soft">
                Closing date
                <input type="date" className="field-input mt-1.5" value={form.closes_on} onChange={(e) => setForm({ ...form, closes_on: e.target.value })} />
              </label>
              <label className="text-xs font-semibold text-charcoal-soft">
                Date you checked it
                <input type="date" className="field-input mt-1.5" value={form.checked_on} onChange={(e) => setForm({ ...form, checked_on: e.target.value })} />
              </label>
            </div>
          )}
          <label className="text-xs font-semibold text-charcoal-soft">
            {isDeadlines ? "Extra details (optional)" : "Text"}
            <textarea className="field-input mt-1.5" rows={isDeadlines ? 2 : 7} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-charcoal-soft">
            {isDeadlines ? "Link to the official page" : "Link (optional)"}
            <input type="url" className="field-input mt-1.5" placeholder="https://" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
            <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-4 mt-7">
        {items === null && <p className="text-charcoal-soft">Loading…</p>}
        {items !== null && loadError && <div className="card text-center text-charcoal-soft py-10">The guide couldn't load. Please refresh the page.</div>}
        {items !== null && !loadError && shown.length === 0 && <div className="card text-center text-charcoal-soft py-10">{current.empty}</div>}
        {shown.map((i) => renderItem(i, false))}
      </div>

      {passed.length > 0 && (
        <div className="mt-10">
          <div className="text-[11px] font-mono uppercase tracking-widest text-charcoal-soft font-medium mb-1">Passed ({passed.length})</div>
          <p className="text-[12.5px] text-charcoal-soft mb-3">Only editors see these. Update the date when applications reopen, or delete them.</p>
          <div className="flex flex-col gap-4 opacity-70">{passed.map((i) => renderItem(i, true))}</div>
        </div>
      )}
    </section>
  );
}
