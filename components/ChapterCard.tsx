"use client";

import { useState } from "react";
import { Chapter } from "@/lib/types";

const TONE_COLORS: Record<string, string> = {
  hopeful: "#e8ff47",
  turbulent: "#ff4747",
  triumphant: "#47ffb2",
  quiet: "#8888aa",
  critical: "#ff8c47",
  experimental: "#b047ff",
};

const TONE_BG: Record<string, string> = {
  hopeful: "rgba(232,255,71,0.04)",
  turbulent: "rgba(255,71,71,0.04)",
  triumphant: "rgba(71,255,178,0.04)",
  quiet: "rgba(136,136,170,0.04)",
  critical: "rgba(255,140,71,0.04)",
  experimental: "rgba(176,71,255,0.04)",
};

export default function ChapterCard({
  chapter,
  index,
}: {
  chapter: Chapter;
  index: number;
}) {
  const [expanded, setExpanded] = useState(index === 0);
  const toneColor = TONE_COLORS[chapter.tone] ?? "#333";
  const toneBg = TONE_BG[chapter.tone] ?? "transparent";

  const paragraphs = chapter.narrative.split("\n\n").filter(Boolean);

  return (
    <div
      id={chapter.id}
      className="border-b border-[#1a1a1a] py-12"
      style={{ scrollMarginTop: "80px" }}
    >
      {/* Chapter header */}
      <div
        className="flex items-start gap-6 cursor-pointer group"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* Chapter number */}
        <div className="shrink-0 w-16 text-right">
          <span
            className="font-[family-name:var(--font-space-mono)] text-2xl font-bold"
            style={{ color: toneColor, opacity: 0.4 }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        {/* Title block */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <span
              className="font-[family-name:var(--font-space-mono)] text-xs tracking-[0.3em] uppercase px-2 py-0.5 border"
              style={{ color: toneColor, borderColor: toneColor, background: toneBg }}
            >
              {chapter.tone}
            </span>
            <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs">
              {chapter.period}
            </span>
          </div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl md:text-3xl font-black text-white group-hover:text-[#e8ff47] transition-colors leading-tight">
            {chapter.title}
          </h2>
        </div>

        {/* Expand toggle */}
        <div className="shrink-0 mt-1">
          <span
            className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs transition-transform inline-block"
            style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}
          >
            ▼
          </span>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="mt-8 pl-6 border-l-2" style={{ borderColor: toneColor, marginLeft: "5.5rem" }}>
          {/* Narrative */}
          <div className="space-y-5 mb-10">
            {paragraphs.map((para, i) => (
              <p
                key={i}
                className="font-[family-name:var(--font-syne)] text-[#aaa] text-base leading-8"
              >
                {para}
              </p>
            ))}
          </div>

          {/* Key moments */}
          {chapter.keyMoments.length > 0 && (
            <div className="mb-8">
              <h3 className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-[0.3em] uppercase mb-4">
                Key Moments
              </h3>
              <div className="space-y-3">
                {chapter.keyMoments.map((m, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <span
                      className="font-[family-name:var(--font-space-mono)] text-xs shrink-0 mt-0.5"
                      style={{ color: toneColor }}
                    >
                      {m.date}
                    </span>
                    <span className="font-[family-name:var(--font-syne)] text-[#666] text-sm leading-relaxed">
                      {m.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contributors */}
          {chapter.contributors.length > 0 && (
            <div>
              <h3 className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-[0.3em] uppercase mb-3">
                Active in this chapter
              </h3>
              <div className="flex flex-wrap gap-2">
                {chapter.contributors.map((c) => (
                  <span
                    key={c}
                    className="font-[family-name:var(--font-space-mono)] text-xs border border-[#1a1a1a] px-3 py-1 text-[#444]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
