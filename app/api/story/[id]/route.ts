import { NextRequest } from "next/server";
import { getAnalysis } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const analysis = await getAnalysis(id);
    if (!analysis) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(analysis);
  } catch (err: any) {
    return Response.json({ error: err?.message ?? "Database error" }, { status: 500 });
  }
}
