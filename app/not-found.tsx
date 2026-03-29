import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-6">
      <span className="font-[family-name:var(--font-space-mono)] text-[#e8ff47] text-6xl font-bold mb-6">
        404
      </span>
      <p className="font-[family-name:var(--font-syne)] text-[#666] text-xl mb-8 text-center">
        This story doesn&apos;t exist yet.
      </p>
      <Link
        href="/"
        className="font-[family-name:var(--font-space-mono)] text-xs border border-[#e8ff47] text-[#e8ff47] px-8 py-4 hover:bg-[#e8ff47] hover:text-[#0a0a0a] transition-colors"
      >
        DIG A NEW STORY
      </Link>
    </main>
  );
}
