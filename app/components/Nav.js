"use client";
import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import { Menu, X, LogIn } from "lucide-react";
import { useAuth } from "./AuthProvider";
import Avatar from "./Avatar";
import usePendingReviews from "./usePendingReviews";
import { supabase } from "@/lib/supabase/client";

const LINKS = [
  { href: "/news", label: "Commercial News" },
  { href: "/challenges", label: "Challenges" },
  { href: "/discussions", label: "Discussions" },
  { href: "/guide", label: "Student Guide" },
  { href: "/contributors", label: "Contributors" },
  { href: "/about", label: "About" },
];

export default function Nav() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const waiting = usePendingReviews(profile?.site_role === "editor");

  return (
    <nav className="sticky top-0 z-40 bg-white/85 backdrop-blur border-b border-line">
      <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="The Commercial Hive" width={32} height={32} />
          <span className="font-display font-semibold text-[17px]">The Commercial <span className="text-amber">Hive</span></span>
        </Link>

        <div className="hidden xl:flex items-center gap-5 whitespace-nowrap">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-[13.5px] font-medium text-charcoal-soft hover:text-charcoal">
              {l.label}
            </Link>
          ))}
          {!user && (
            <Link href="/profile" className="text-[13.5px] font-medium text-charcoal-soft hover:text-charcoal">My Hive</Link>
          )}
          {profile?.site_role === "editor" && (
            <Link href="/review" className="text-[13.5px] font-medium text-amber inline-flex items-center gap-1.5">
              Review Queue{waiting > 0 && <WaitingDot count={waiting} />}
            </Link>
          )}
          {user && (
            <Link href="/news/submit" className="btn-ghost">Submit an Article</Link>
          )}
          {user ? (
            <Link href="/profile" className="flex items-center gap-2">
              <Avatar photo={profile?.photo_url} name={profile?.name} size={28} />
              <span className="text-[13.5px] font-medium">{profile?.name?.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link href="/login" className="btn-ghost inline-flex items-center gap-1.5"><LogIn size={14} /> Sign In</Link>
          )}
        </div>

        <button className="xl:hidden relative" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
          {!open && waiting > 0 && <span className="absolute -top-0.5 -right-1"><WaitingDot count={waiting} /></span>}
        </button>
      </div>

      {open && (
        <div className="xl:hidden flex flex-col gap-1 px-6 pb-4 border-t border-line">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-2.5 border-b border-line text-sm" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href="/profile" className="py-2.5 border-b border-line text-sm" onClick={() => setOpen(false)}>My Hive</Link>
          {profile?.site_role === "editor" && (
            <Link href="/review" className="py-2.5 border-b border-line text-sm text-amber flex items-center gap-2" onClick={() => setOpen(false)}>
              Review Queue{waiting > 0 && <WaitingDot count={waiting} />}
            </Link>
          )}
          {user && (
            <Link href="/news/submit" className="py-2.5 border-b border-line text-sm" onClick={() => setOpen(false)}>Submit an Article</Link>
          )}
          {!user && (
            <Link href="/login" className="btn-ghost mt-3 justify-center inline-flex items-center gap-1.5" onClick={() => setOpen(false)}>
              <LogIn size={14} /> Sign In
            </Link>
          )}
          {user && (
            <button className="btn-ghost mt-3" onClick={() => supabase.auth.signOut()}>Sign out</button>
          )}
        </div>
      )}
    </nav>
  );
}

// Red dot telling editors something is waiting for them.
function WaitingDot({ count }) {
  const label = `${count} waiting for review`;
  return <span role="img" aria-label={label} title={label} className="block w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-white" />;
}
