"use client";

import { useEffect, useRef } from "react";

/**
 * Isi muncul sekali saat masuk layar; jarak, durasi, dan jeda diatur lewat variabel --reveal-* (lihat globals.css).
 * Disembunyikan oleh JavaScript, bukan oleh HTML dari server, supaya tetap terbaca jika JavaScript gagal.
 */
export default function Reveal({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.reveal = "pending";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.reveal = "shown";
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
