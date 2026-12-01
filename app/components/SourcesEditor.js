"use client";
import { Plus, X } from "lucide-react";
import { MAX_SOURCES } from "@/lib/sources";

// Rows of "source name" + optional link. `rows` is [{ title, url }].
export default function SourcesEditor({ rows, onChange }) {
  function update(i, key, value) {
    onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <div key={i} className="flex gap-2 items-start">
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <input className="field-input" maxLength={300} aria-label={`Source ${i + 1} name`}
              placeholder="e.g. Competition and Markets Authority, merger inquiry report"
              value={row.title} onChange={(e) => update(i, "title", e.target.value)} />
            <input className="field-input" inputMode="url" aria-label={`Source ${i + 1} link (optional)`}
              placeholder="Link (optional), e.g. https://www.gov.uk/..."
              value={row.url} onChange={(e) => update(i, "url", e.target.value)} />
          </div>
          <button type="button" className="p-2 text-charcoal-soft hover:text-red-600" aria-label={`Remove source ${i + 1}`}
            onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            <X size={16} />
          </button>
        </div>
      ))}
      {rows.length < MAX_SOURCES && (
        <button type="button" className="btn-ghost self-start inline-flex items-center gap-1.5"
          onClick={() => onChange([...rows, { title: "", url: "" }])}>
          <Plus size={13} /> {rows.length === 0 ? "Add a source" : "Add another source"}
        </button>
      )}
    </div>
  );
}
