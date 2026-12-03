import { NextRequest, NextResponse } from "next/server";
import { searchCatalogWithBenchmark } from "@/server/repositories/catalog.repo";

/**
 * GET /api/compare?q=...&category=...
 * Returns matching store products alongside a matching bazaar benchmark when applicable.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const q = searchParams.get("q") ?? undefined;
    const category = searchParams.get("category") ?? undefined;

    const result = await searchCatalogWithBenchmark(q, category);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in GET /api/compare:", error);
    return NextResponse.json(
      { error: "Failed to fetch product comparison data." },
      { status: 500 }
    );
  }
}
