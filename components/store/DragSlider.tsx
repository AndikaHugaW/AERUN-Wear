"use client";

import { useRef } from "react";
import { useT } from "@/components/LocaleProvider";

/** Jarak meluncur setelah dilepas = kecepatan (px/ms) × nilai ini. */
const MOMENTUM_MS = 300;

/** Baris kartu yang bisa digeser. Layar sentuh memakai scroll dan snap bawaan; mouse memakai drag di bawah ini. */
export default function DragSlider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const listRef = useRef<HTMLUListElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0 });

  const moveLabel = (e: React.PointerEvent) => {
    const list = listRef.current;
    const label = labelRef.current;
    if (!list || !label) return;
    const visible = e.pointerType === "mouse" && e.type !== "pointerleave" && list.scrollWidth > list.clientWidth;
    const box = list.getBoundingClientRect();
    label.style.opacity = visible ? "1" : "0";
    label.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top + 24}px) translateX(-50%)`;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    drag.current.moved = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const list = e.currentTarget;
    list.scrollTo({ left: list.scrollLeft, behavior: "instant" });
    drag.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScroll: list.scrollLeft,
      lastX: e.clientX,
      lastTime: e.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    moveLabel(e);
    const state = drag.current;
    if (!state.active) return;
    if (!state.moved && Math.abs(e.clientX - state.startX) < 5) return;
    if (!state.moved) e.currentTarget.setPointerCapture(e.pointerId);
    state.moved = true;
    state.velocity = (state.lastX - e.clientX) / Math.max(1, e.timeStamp - state.lastTime);
    state.lastX = e.clientX;
    state.lastTime = e.timeStamp;
    e.currentTarget.scrollLeft = state.startScroll + state.startX - e.clientX;
  };

  const endDrag = (e: React.PointerEvent<HTMLUListElement>) => {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    if (!state.moved) return;
    const list = e.currentTarget;
    const held = e.timeStamp - state.lastTime > 100;
    const target = list.scrollLeft + (held ? 0 : state.velocity * MOMENTUM_MS);
    const first = (list.children[0] as HTMLElement).offsetLeft;
    const stops = Array.from(list.children, (item) => (item as HTMLElement).offsetLeft - first);
    const left = stops.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left, behavior: reduced ? "instant" : "smooth" });
  };

  return (
    <div className="relative" onPointerLeave={moveLabel}>
      <ul
        ref={listRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (!drag.current.moved) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="scrollbar-hide relative flex select-none gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 lg:scroll-px-10 lg:px-10 [@media(pointer:coarse)]:snap-x [@media(pointer:coarse)]:snap-mandatory"
      >
        {children}
      </ul>
      <span
        ref={labelRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 hidden whitespace-nowrap rounded-sm bg-black px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-150 [@media(hover:hover)]:lg:block"
      >
        {t("Klik & geser")}
      </span>
    </div>
  );
}
