import { Octokit } from "@octokit/rest";
import { CommitData } from "./types";

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

export function parseRepoUrl(url: string): { owner: string; repo: string } {
  const cleaned = url.replace(/\.git$/, "").replace(/\/$/, "");
  const match = cleaned.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/);
  if (!match) throw new Error("Invalid GitHub repository URL");
  return { owner: match[1], repo: match[2] };
}

export async function getRepoMetadata(owner: string, repo: string) {
  const { data } = await octokit.repos.get({ owner, repo });
  return {
    description: data.description,
    stars: data.stargazers_count,
    forks: data.forks_count,
    language: data.language,
    topics: data.topics ?? [],
  };
}

export async function fetchCommitHistory(
  owner: string,
  repo: string,
  maxFetch = 1000
): Promise<CommitData[]> {
  const allCommits: CommitData[] = [];
  let page = 1;
  const perPage = 100;

  while (allCommits.length < maxFetch) {
    const { data } = await octokit.repos.listCommits({
      owner,
      repo,
      per_page: perPage,
      page,
    });

    if (data.length === 0) break;

    // Fetch stats for each commit in parallel (batches of 10 to avoid rate limits)
    const batch = data.slice(0, 20);
    const statsResults = await Promise.allSettled(
      batch.map((c) =>
        octokit.repos.getCommit({ owner, repo, ref: c.sha })
      )
    );

    for (let i = 0; i < data.length; i++) {
      const c = data[i];
      const statsResult = i < statsResults.length ? statsResults[i] : null;
      const stats =
        statsResult?.status === "fulfilled" ? statsResult.value.data.stats : null;

      allCommits.push({
        sha: c.sha.slice(0, 7),
        message: (c.commit.message || "").split("\n")[0].slice(0, 200),
        author: c.commit.author?.name ?? c.commit.committer?.name ?? "Unknown",
        authorEmail: c.commit.author?.email ?? "",
        date: c.commit.author?.date ?? c.commit.committer?.date ?? "",
        additions: stats?.additions ?? 0,
        deletions: stats?.deletions ?? 0,
        changedFiles: (c as any).files?.length ?? 0,
      });
    }

    // For the rest of the page (beyond batch of 20), add without stats
    for (let i = 20; i < data.length; i++) {
      const c = data[i];
      if (!allCommits.find((x) => x.sha === c.sha.slice(0, 7))) {
        allCommits.push({
          sha: c.sha.slice(0, 7),
          message: (c.commit.message || "").split("\n")[0].slice(0, 200),
          author: c.commit.author?.name ?? c.commit.committer?.name ?? "Unknown",
          authorEmail: c.commit.author?.email ?? "",
          date: c.commit.author?.date ?? c.commit.committer?.date ?? "",
          additions: 0,
          deletions: 0,
          changedFiles: 0,
        });
      }
    }

    if (data.length < perPage) break;
    page++;
  }

  return allCommits;
}

/**
 * Smart sampling: preserves narrative arc by taking genesis, middle pivots, and recent history.
 * For repos with <= 300 commits, returns all. Otherwise stratifies into 300 representative commits.
 */
export function sampleCommits(commits: CommitData[], target = 300): CommitData[] {
  if (commits.length <= target) return commits;

  const headCount = 60; // first 60 commits — genesis
  const tailCount = 60; // last 60 — present day
  const midCount = target - headCount - tailCount;

  const head = commits.slice(0, headCount);
  const tail = commits.slice(commits.length - tailCount);
  const middle = commits.slice(headCount, commits.length - tailCount);

  // Evenly spaced sample from middle
  const step = Math.floor(middle.length / midCount);
  const midSample: CommitData[] = [];
  for (let i = 0; i < midCount; i++) {
    const idx = Math.min(i * step, middle.length - 1);
    midSample.push(middle[idx]);
  }

  return [...head, ...midSample, ...tail];
}
