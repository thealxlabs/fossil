import Anthropic from "@anthropic-ai/sdk";
import { CommitData, Narrative } from "./types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function formatCommitsForPrompt(commits: CommitData[]): string {
  return commits
    .map((c) => {
      const stats =
        c.additions || c.deletions
          ? ` [+${c.additions}/-${c.deletions}]`
          : "";
      return `${c.date.slice(0, 10)} | ${c.author} | ${c.sha} | ${c.message}${stats}`;
    })
    .join("\n");
}

export async function generateNarrative(
  repoOwner: string,
  repoName: string,
  commits: CommitData[],
  totalCommits: number,
  repoDescription: string | null
): Promise<Narrative> {
  const commitLog = formatCommitsForPrompt(commits);
  const topContributorMap = new Map<string, number>();
  for (const c of commits) {
    topContributorMap.set(c.author, (topContributorMap.get(c.author) ?? 0) + 1);
  }
  const topContributors = [...topContributorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, commits: count }));

  const firstDate = commits[commits.length - 1]?.date?.slice(0, 10) ?? "";
  const lastDate = commits[0]?.date?.slice(0, 10) ?? "";

  const systemPrompt = `You are a master storyteller who reads git commit histories and writes compelling, literary narratives about software projects. You craft stories the way a historian would — finding the human drama, the pivots, the near-death experiences, the moments of triumph hidden in commit messages and code churn.

Your narratives are:
- Vivid, specific, and grounded in the actual commit data
- Structured into 4-7 chapters that each represent a distinct phase or era
- Honest about turbulent periods (lots of deletions, urgent fix commits, contributor churn)
- Celebratory about breakthroughs (sudden bursts of new files, new contributors arriving)
- Written in present tense for immediacy
- Named with evocative chapter titles (not just "Chapter 1: Beginning")

You must respond with ONLY valid JSON matching the exact schema provided. No prose outside the JSON.`;

  const userPrompt = `Repository: ${repoOwner}/${repoName}
${repoDescription ? `Description: ${repoDescription}` : ""}
Total commits in repo: ${totalCommits}
Commits analyzed (sampled): ${commits.length}
Date range: ${firstDate} → ${lastDate}

COMMIT LOG (newest first):
${commitLog}

Generate the narrative JSON for this repository's life story. Respond with ONLY this JSON structure:

{
  "title": "The Story of [repo name] — a catchy, literary title",
  "subtitle": "a one-line poetic subtitle capturing the project's essence",
  "chapters": [
    {
      "id": "ch1",
      "title": "Evocative Chapter Title",
      "period": "Mon YYYY – Mon YYYY",
      "narrative": "3-5 paragraphs of vivid, literary prose about this era. Reference specific commit messages, author names, and patterns you observe. Use present tense.",
      "tone": "hopeful",
      "keyMoments": [
        { "date": "YYYY-MM-DD", "description": "specific notable event from the commits" }
      ],
      "contributors": ["contributor names active in this chapter"],
      "commitRange": { "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" }
    }
  ],
  "epilogue": "2-3 paragraphs reflecting on the project's overall arc, what it achieved, where it seems to be heading",
  "stats": {
    "totalCommits": ${totalCommits},
    "analyzedCommits": ${commits.length},
    "topContributors": ${JSON.stringify(topContributors)},
    "timespan": "X years Y months",
    "firstCommitDate": "${firstDate}",
    "lastCommitDate": "${lastDate}"
  }
}

Tone values must be one of: "hopeful", "turbulent", "triumphant", "quiet", "critical", "experimental"
Generate 4-7 chapters that cover distinct phases. Make the narrative genuinely compelling.`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8000,
    messages: [{ role: "user", content: userPrompt }],
    system: systemPrompt,
  });

  const content = message.content[0];
  if (content.type !== "text") throw new Error("Unexpected response type from Anthropic");

  // Strip any markdown code fences if present
  const raw = content.text.trim().replace(/^```json\n?/, "").replace(/\n?```$/, "");

  try {
    const narrative = JSON.parse(raw) as Narrative;
    // Ensure stats are populated
    narrative.stats.topContributors = topContributors;
    narrative.stats.totalCommits = totalCommits;
    narrative.stats.analyzedCommits = commits.length;
    narrative.stats.firstCommitDate = firstDate;
    narrative.stats.lastCommitDate = lastDate;
    return narrative;
  } catch {
    throw new Error(`Failed to parse narrative JSON: ${raw.slice(0, 200)}`);
  }
}
