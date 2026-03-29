import { NextRequest } from "next/server";
import { nanoid } from "nanoid";
import { parseRepoUrl, getRepoMetadata, fetchCommitHistory, sampleCommits } from "@/lib/github";
import { generateNarrative } from "@/lib/anthropic";
import { storeAnalysis, initDb } from "@/lib/db";
import { StreamEvent } from "@/lib/types";

export const maxDuration = 300;

function send(controller: ReadableStreamDefaultController, event: StreamEvent) {
  const encoder = new TextEncoder();
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
}

export async function POST(req: NextRequest) {
  const { repoUrl } = await req.json();

  if (!repoUrl || typeof repoUrl !== "string") {
    return new Response(JSON.stringify({ error: "repoUrl required" }), { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Parse URL
        let owner: string, repo: string;
        try {
          ({ owner, repo } = parseRepoUrl(repoUrl));
        } catch {
          send(controller, { status: "error", message: "Invalid GitHub URL", error: "Could not parse repository URL. Use format: https://github.com/owner/repo" });
          controller.close();
          return;
        }

        send(controller, { status: "fetching", message: `Fetching commit history for ${owner}/${repo}...` });

        // Fetch metadata + commits in parallel
        let metadata: Awaited<ReturnType<typeof getRepoMetadata>>;
        let allCommits: Awaited<ReturnType<typeof fetchCommitHistory>>;

        try {
          [metadata, allCommits] = await Promise.all([
            getRepoMetadata(owner, repo),
            fetchCommitHistory(owner, repo, 1000),
          ]);
        } catch (err: any) {
          const msg = err?.status === 404
            ? "Repository not found or is private."
            : err?.status === 403
            ? "GitHub API rate limit hit. Try again in a moment."
            : `Failed to fetch from GitHub: ${err?.message ?? "unknown error"}`;
          send(controller, { status: "error", message: msg, error: msg });
          controller.close();
          return;
        }

        if (allCommits.length === 0) {
          send(controller, { status: "error", message: "Repository has no commits.", error: "Empty repository" });
          controller.close();
          return;
        }

        const totalCommits = allCommits.length;
        send(controller, { status: "sampling", message: `Fetched ${totalCommits} commits. Sampling for analysis...` });

        const sampled = sampleCommits(allCommits, 300);

        send(controller, { status: "analyzing", message: `Generating narrative with ${sampled.length} representative commits...` });

        let narrative: Awaited<ReturnType<typeof generateNarrative>>;
        try {
          narrative = await generateNarrative(owner, repo, sampled, totalCommits, metadata.description);
        } catch (err: any) {
          send(controller, { status: "error", message: "AI narrative generation failed.", error: err?.message ?? "Anthropic API error" });
          controller.close();
          return;
        }

        send(controller, { status: "storing", message: "Saving your story..." });

        await initDb();
        const id = nanoid(10);
        await storeAnalysis(id, repoUrl, owner, repo, narrative, metadata);

        send(controller, { status: "done", message: "Story ready!", id, narrative });
        controller.close();
      } catch (err: any) {
        send(controller, { status: "error", message: "An unexpected error occurred.", error: err?.message ?? "Unknown error" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
