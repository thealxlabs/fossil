"use client";

import { useState } from "react";
import { Analysis, Chapter } from "@/lib/types";
import ChapterCard from "./ChapterCard";

const TONE_COLORS: Record<string, string> = {
  hopeful: "#e8ff47",
  turbulent: "#ff4747",
  triumphant: "#47ffb2",
  quiet: "#8888aa",
  critical: "#ff8c47",
  experimental: "#b047ff",
};

const TONE_LABELS: Record<string, string> = {
  hopeful: "HOPEFUL",
  turbulent: "TURBULENT",
  triumphant: "TRIUMPHANT",
  quiet: "QUIET",
  critical: "CRITICAL",
  experimental: "EXPERIMENTAL",
};

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function StoryViewer({ analysis }: { analysis: Analysis }) {
  const { narrative, repoOwner, repoName, repoMetadata, id, createdAt } = analysis;
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/story/${id}`
    : `/story/${id}`;

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Top nav */}
      <header className="border-b border-[#1a1a1a] px-6 py-4 flex items-center justify-between sticky top-0 bg-[#0a0a0a] z-50">
        <a
          href="/"
          className="font-[family-name:var(--font-space-mono)] text-[#e8ff47] text-sm tracking-[0.2em] uppercase font-bold hover:text-white transition-colors"
        >
          FOSSIL
        </a>
        <div className="flex items-center gap-4">
          <a
            href={`https://github.com/${repoOwner}/${repoName}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-[family-name:var(--font-space-mono)] text-[#444] text-xs hover:text-[#e8ff47] transition-colors"
          >
            {repoOwner}/{repoName} ↗
          </a>
          <button
            onClick={copyLink}
            className="font-[family-name:var(--font-space-mono)] text-xs border border-[#222] px-4 py-2 text-[#666] hover:border-[#e8ff47] hover:text-[#e8ff47] transition-colors"
          >
            {copied ? "COPIED!" : "SHARE"}
          </button>
        </div>
      </header>

      {/* Story header */}
      <div className="border-b border-[#1a1a1a] px-6 py-16 max-w-5xl mx-auto">
        <div className="mb-4 flex items-center gap-4 flex-wrap">
          <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-[0.3em] uppercase">
            {repoOwner}/{repoName}
          </span>
          {repoMetadata.language && (
            <span className="font-[family-name:var(--font-space-mono)] text-xs border border-[#222] px-2 py-0.5 text-[#444]">
              {repoMetadata.language}
            </span>
          )}
          <span className="font-[family-name:var(--font-space-mono)] text-xs text-[#333]">
            ★ {repoMetadata.stars.toLocaleString()}
          </span>
        </div>

        <h1 className="font-[family-name:var(--font-syne)] text-4xl md:text-6xl font-black text-white leading-none mb-4">
          {narrative.title}
        </h1>
        <p className="font-[family-name:var(--font-syne)] text-[#666] text-xl md:text-2xl font-medium">
          {narrative.subtitle}
        </p>

        {/* Stats bar */}
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-px bg-[#1a1a1a]">
          {[
            { label: "TOTAL COMMITS", value: narrative.stats.totalCommits.toLocaleString() },
            { label: "TIMESPAN", value: narrative.stats.timespan },
            { label: "CHAPTERS", value: narrative.chapters.length },
            { label: "TOP CONTRIBUTOR", value: narrative.stats.topContributors[0]?.name ?? "—" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-[#0d0d0d] p-4">
              <div className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-widest mb-2">
                {label}
              </div>
              <div className="font-[family-name:var(--font-space-mono)] text-white text-sm font-bold truncate">
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chapter arc bar */}
      <div className="border-b border-[#1a1a1a] px-6 py-4 max-w-5xl mx-auto">
        <div className="flex gap-1 items-center">
          {narrative.chapters.map((ch, i) => (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              title={ch.title}
              className="flex-1 h-2 transition-colors hover:opacity-100"
              style={{
                background: TONE_COLORS[ch.tone] ?? "#333",
                opacity: 0.7,
              }}
            />
          ))}
        </div>
        <div className="flex justify-between mt-2">
          <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs">
            {formatDate(narrative.stats.firstCommitDate)}
          </span>
          <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs">
            {formatDate(narrative.stats.lastCommitDate)}
          </span>
        </div>
      </div>

      {/* Chapters */}
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-0">
        {narrative.chapters.map((chapter, i) => (
          <ChapterCard key={chapter.id} chapter={chapter} index={i} />
        ))}

        {/* Epilogue */}
        <div className="border-t border-[#1a1a1a] pt-16 mt-8">
          <div className="flex items-center gap-4 mb-8">
            <span className="font-[family-name:var(--font-space-mono)] text-[#e8ff47] text-xs tracking-[0.4em] uppercase">
              Epilogue
            </span>
            <div className="flex-1 h-px bg-[#1a1a1a]" />
          </div>
          <div className="prose prose-invert max-w-none">
            {narrative.epilogue.split("\n\n").map((para, i) => (
              <p
                key={i}
                className="font-[family-name:var(--font-syne)] text-[#888] text-lg leading-relaxed mb-6"
              >
                {para}
              </p>
            ))}
          </div>
        </div>

        {/* Contributors */}
        {narrative.stats.topContributors.length > 0 && (
          <div className="border-t border-[#1a1a1a] pt-16 mt-8">
            <div className="flex items-center gap-4 mb-8">
              <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-[0.4em] uppercase">
                The Cast
              </span>
              <div className="flex-1 h-px bg-[#1a1a1a]" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-[#1a1a1a]">
              {narrative.stats.topContributors.map((c) => (
                <div key={c.name} className="bg-[#0d0d0d] p-4">
                  <div className="font-[family-name:var(--font-space-mono)] text-white text-sm truncate mb-1">
                    {c.name}
                  </div>
                  <div className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs">
                    {c.commits} commits
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1a1a1a] px-6 py-8 max-w-5xl mx-auto mt-16 flex items-center justify-between flex-wrap gap-4">
        <div>
          <a
            href="/"
            className="font-[family-name:var(--font-space-mono)] text-[#e8ff47] text-sm tracking-widest uppercase hover:text-white transition-colors"
          >
            FOSSIL
          </a>
          <p className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs mt-1">
            Generated {new Date(createdAt).toLocaleDateString()}
          </p>
        </div>
        <button
          onClick={copyLink}
          className="font-[family-name:var(--font-space-mono)] text-xs border border-[#222] px-6 py-3 text-[#666] hover:border-[#e8ff47] hover:text-[#e8ff47] transition-colors"
        >
          {copied ? "LINK COPIED!" : "COPY SHARE LINK"}
        </button>
      </footer>
    </div>
  );
}
