"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { StreamEvent } from "@/lib/types";

const EXAMPLE_REPOS = [
  "https://github.com/torvalds/linux",
  "https://github.com/facebook/react",
  "https://github.com/vercel/next.js",
  "https://github.com/antirez/redis",
];

const TONE_COLORS: Record<string, string> = {
  hopeful: "#e8ff47",
  turbulent: "#ff4747",
  triumphant: "#47ffb2",
  quiet: "#8888aa",
  critical: "#ff8c47",
  experimental: "#b047ff",
};

export default function LandingPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusPhase, setStatusPhase] = useState<StreamEvent["status"] | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const phases: StreamEvent["status"][] = ["fetching", "sampling", "analyzing", "storing", "done"];
  const phaseLabels: Record<string, string> = {
    fetching: "01 / FETCHING COMMITS",
    sampling: "02 / SAMPLING HISTORY",
    analyzing: "03 / GENERATING NARRATIVE",
    storing: "04 / SAVING STORY",
    done: "05 / COMPLETE",
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || loading) return;

    setLoading(true);
    setError("");
    setStatusMsg("");
    setStatusPhase(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl: url.trim() }),
      });

      if (!res.body) throw new Error("No response stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event: StreamEvent = JSON.parse(line.slice(6));
            setStatusMsg(event.message);
            setStatusPhase(event.status);

            if (event.status === "error") {
              setError(event.error ?? event.message);
              setLoading(false);
              return;
            }

            if (event.status === "done" && event.id) {
              router.push(`/story/${event.id}`);
              return;
            }
          } catch {}
        }
      }
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#1a1a1a] px-6 py-4 flex items-center justify-between">
        <span className="font-[family-name:var(--font-space-mono)] text-[#e8ff47] text-sm tracking-[0.2em] uppercase font-bold">
          FOSSIL
        </span>
        <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-widest uppercase">
          git archaeology
        </span>
      </header>

      {/* Hero */}
      <div className="flex-1 flex flex-col justify-center px-6 py-20 max-w-4xl mx-auto w-full">
        <div className="mb-2">
          <span className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-[0.4em] uppercase">
            every repo has a story
          </span>
        </div>

        <h1 className="font-[family-name:var(--font-syne)] text-5xl md:text-7xl font-black leading-none tracking-tight mb-6 text-white">
          We dig it up.
        </h1>

        <p className="font-[family-name:var(--font-syne)] text-[#666] text-lg md:text-xl max-w-xl mb-12 leading-relaxed">
          Paste a public GitHub repo URL. Get back a literary narrative of its entire
          history — chapters, pivots, near-death moments, the arc of how it became
          what it is.
        </p>

        {/* Input form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex border border-[#222] bg-[#0d0d0d] overflow-hidden">
            <input
              ref={inputRef}
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              disabled={loading}
              className="flex-1 bg-transparent font-[family-name:var(--font-space-mono)] text-sm text-white placeholder-[#333] px-5 py-4 outline-none border-none"
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="bg-[#e8ff47] text-[#0a0a0a] font-[family-name:var(--font-space-mono)] text-xs font-bold tracking-[0.2em] uppercase px-8 py-4 hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {loading ? "DIGGING..." : "DIG IT UP"}
            </button>
          </div>
        </form>

        {/* Progress */}
        {loading && (
          <div className="border border-[#1a1a1a] bg-[#0d0d0d] p-6 mb-8">
            <div className="flex gap-3 mb-5 flex-wrap">
              {phases.slice(0, 5).map((phase) => {
                const currentIdx = phases.indexOf(statusPhase ?? "fetching");
                const phaseIdx = phases.indexOf(phase);
                const isActive = phase === statusPhase;
                const isDone = phaseIdx < currentIdx;
                return (
                  <span
                    key={phase}
                    className={`font-[family-name:var(--font-space-mono)] text-xs px-3 py-1 border transition-colors ${
                      isActive
                        ? "border-[#e8ff47] text-[#e8ff47] bg-[#e8ff4710]"
                        : isDone
                        ? "border-[#333] text-[#555]"
                        : "border-[#1a1a1a] text-[#222]"
                    }`}
                  >
                    {phaseLabels[phase]}
                  </span>
                );
              })}
            </div>
            <p className="font-[family-name:var(--font-space-mono)] text-[#555] text-sm">
              {statusMsg}
            </p>
            <div className="mt-4 h-px bg-[#1a1a1a] overflow-hidden">
              <div
                className="h-full bg-[#e8ff47] transition-all duration-700"
                style={{
                  width: `${((phases.indexOf(statusPhase ?? "fetching") + 1) / phases.length) * 100}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="border border-[#ff4747] bg-[#ff474710] p-4 mb-8">
            <p className="font-[family-name:var(--font-space-mono)] text-[#ff4747] text-sm">
              ERROR: {error}
            </p>
          </div>
        )}

        {/* Examples */}
        {!loading && (
          <div>
            <p className="font-[family-name:var(--font-space-mono)] text-[#333] text-xs tracking-widest uppercase mb-3">
              Try these
            </p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_REPOS.map((repo) => {
                const parts = repo.replace("https://github.com/", "").split("/");
                return (
                  <button
                    key={repo}
                    onClick={() => setUrl(repo)}
                    className="font-[family-name:var(--font-space-mono)] text-xs text-[#444] border border-[#1a1a1a] px-3 py-2 hover:text-[#e8ff47] hover:border-[#e8ff47] transition-colors"
                  >
                    {parts[0]}/{parts[1]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1a1a1a] px-6 py-4 flex items-center justify-between">
        <span className="font-[family-name:var(--font-space-mono)] text-[#222] text-xs">
          Powered by Anthropic + GitHub API
        </span>
        <span className="font-[family-name:var(--font-space-mono)] text-[#222] text-xs">
          results are cached + shareable
        </span>
      </footer>
    </main>
  );
}
