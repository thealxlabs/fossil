import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAnalysis } from "@/lib/db";
import StoryViewer from "@/components/StoryViewer";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const analysis = await getAnalysis(id);
    if (!analysis) return { title: "Story not found — fossil" };
    return {
      title: `${analysis.narrative.title} — fossil`,
      description: analysis.narrative.subtitle,
      openGraph: {
        title: analysis.narrative.title,
        description: `${analysis.narrative.subtitle} | ${analysis.narrative.stats.totalCommits.toLocaleString()} commits, ${analysis.narrative.chapters.length} chapters`,
      },
    };
  } catch {
    return { title: "fossil" };
  }
}

export default async function StoryPage({ params }: Props) {
  const { id } = await params;
  const analysis = await getAnalysis(id);

  if (!analysis) notFound();

  return <StoryViewer analysis={analysis} />;
}
