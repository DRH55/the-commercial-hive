"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export const REVIEWS_CHANGED = "hive:reviews-changed";

// How many things are waiting in the Review Queue. Re-checks when the editor moves
// between pages, comes back to the tab, makes a decision, and once a minute.
export default function usePendingReviews(isEditor) {
  const [count, setCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    if (!isEditor) { setCount(0); return; }
    let live = true;
    async function check() {
      const [articles, applications] = await Promise.all(["articles", "applications"].map((table) =>
        supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "pending")));
      if (live) setCount((articles.count || 0) + (applications.count || 0));
    }
    check();
    const timer = setInterval(check, 60000);
    window.addEventListener("focus", check);
    window.addEventListener(REVIEWS_CHANGED, check);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener(REVIEWS_CHANGED, check);
    };
  }, [isEditor, pathname]);

  return count;
}
