export interface CommitData {
  sha: string;
  message: string;
  author: string;
  authorEmail: string;
  date: string;
  additions: number;
  deletions: number;
  changedFiles: number;
}

export interface KeyMoment {
  date: string;
  description: string;
}

export interface Chapter {
  id: string;
  title: string;
  period: string;
  narrative: string;
  tone: "hopeful" | "turbulent" | "triumphant" | "quiet" | "critical" | "experimental";
  keyMoments: KeyMoment[];
  contributors: string[];
  commitRange: { start: string; end: string };
}

export interface Narrative {
  title: string;
  subtitle: string;
  chapters: Chapter[];
  epilogue: string;
  stats: {
    totalCommits: number;
    analyzedCommits: number;
    topContributors: { name: string; commits: number }[];
    timespan: string;
    firstCommitDate: string;
    lastCommitDate: string;
  };
}

export interface Analysis {
  id: string;
  repoUrl: string;
  repoOwner: string;
  repoName: string;
  narrative: Narrative;
  createdAt: string;
  repoMetadata: {
    description: string | null;
    stars: number;
    forks: number;
    language: string | null;
    topics: string[];
  };
}

export interface AnalyzeRequest {
  repoUrl: string;
}

export interface StreamEvent {
  status: "fetching" | "sampling" | "analyzing" | "storing" | "done" | "error";
  message: string;
  id?: string;
  narrative?: Narrative;
  error?: string;
}
