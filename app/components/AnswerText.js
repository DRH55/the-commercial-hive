"use client";
import { useState } from "react";

const LIMIT = 420;

// A challenge answer. Long ones start folded so a list of them stays readable.
export default function AnswerText({ text }) {
  const long = text.length > LIMIT || text.split("\n").length > 6;
  const [open, setOpen] = useState(false);

  return (
    <div>
      <p className={`text-[14.5px] leading-[1.8] whitespace-pre-line break-words ${long && !open ? "line-clamp-5" : ""}`}>{text}</p>
      {long && (
        <button type="button" className="text-[13px] font-semibold text-amber mt-2 print:hidden" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Show less" : "Read full answer"}
        </button>
      )}
    </div>
  );
}
