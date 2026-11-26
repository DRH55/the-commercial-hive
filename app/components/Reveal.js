"use client";
import { useEffect, useRef, useState } from "react";

// Fades a block up as it scrolls into view. Anything already on screen, and
// anyone who has asked their device for less motion, sees it straight away.
export default function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setHidden(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHidden(false);
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`transition-all duration-700 ease-out ${hidden ? "opacity-0 translate-y-6" : ""} ${className}`}>
      {children}
    </div>
  );
}
