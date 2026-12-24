"use client";

import { useId, useState } from "react";

export interface AccordionSection {
  title: string;
  lines: string[];
}

function Item({ title, lines }: AccordionSection) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="border-b border-neutral-200">
      <h3>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center justify-between gap-4 py-5 text-left text-xl font-medium text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          {title}
          <svg
            className={`h-5 w-5 shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 9 7 7 7-7" />
          </svg>
        </button>
      </h3>
      <div
        id={panelId}
        className={`accordion-panel grid transition-[grid-template-rows,visibility] duration-[450ms] ease-out motion-reduce:transition-none ${
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <ul
            className={`space-y-2 pb-6 text-sm leading-relaxed text-gray-600 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
              open ? "opacity-100 delay-[50ms]" : "translate-y-1 opacity-0"
            }`}
          >
            {lines.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Accordion({ sections }: { sections: AccordionSection[] }) {
  return (
    <>
      <noscript>
        <style>{".accordion-panel{grid-template-rows:1fr;visibility:visible}.accordion-panel ul{opacity:1}"}</style>
      </noscript>
      {sections.map((section) => (
        <Item key={section.title} {...section} />
      ))}
    </>
  );
}
