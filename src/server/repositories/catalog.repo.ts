import type { BazaarBenchmark, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type CatalogProductWithStore = Prisma.ProductGetPayload<{
  include: { store: true };
}>;

export interface CatalogSearchResult {
  products: CatalogProductWithStore[];
  benchmark: BazaarBenchmark | null;
}

/**
 * Searches products with their store details and resolves a matching bazaar
 * benchmark when the results (or active style filter) share a single styleTag.
 */
export async function searchCatalogWithBenchmark(
  query?: string,
  category?: string
): Promise<CatalogSearchResult> {
  const trimmedQuery = query?.trim() ?? "";
  const trimmedCategory = category?.trim() ?? "";
  const hasCategoryFilter =
    trimmedCategory.length > 0 && trimmedCategory.toLowerCase() !== "all";

  const conditions: Prisma.ProductWhereInput[] = [];

  if (trimmedQuery.length > 0) {
    conditions.push({
      OR: [
        { title: { contains: trimmedQuery, mode: "insensitive" } },
        { styleTag: { contains: trimmedQuery, mode: "insensitive" } },
        { category: { contains: trimmedQuery, mode: "insensitive" } },
        { fabric: { contains: trimmedQuery, mode: "insensitive" } },
        { store: { name: { contains: trimmedQuery, mode: "insensitive" } } },
      ],
    });
  }

  if (hasCategoryFilter) {
    conditions.push({
      OR: [
        { styleTag: { equals: trimmedCategory, mode: "insensitive" } },
        { category: { equals: trimmedCategory, mode: "insensitive" } },
      ],
    });
  }

  const where: Prisma.ProductWhereInput =
    conditions.length > 0 ? { AND: conditions } : {};

  const products = await prisma.product.findMany({
    where,
    include: { store: true },
    orderBy: [{ inStock: "desc" }, { priceInr: "asc" }, { title: "asc" }],
  });

  const distinctStyleTags = Array.from(
    new Set(products.map((product) => product.styleTag))
  );

  let benchmark: BazaarBenchmark | null = null;

  if (distinctStyleTags.length === 1) {
    benchmark = await prisma.bazaarBenchmark.findUnique({
      where: { styleTag: distinctStyleTags[0] },
    });
  } else if (products.length === 0 && hasCategoryFilter) {
    benchmark = await prisma.bazaarBenchmark.findFirst({
      where: { styleTag: { equals: trimmedCategory, mode: "insensitive" } },
    });
  }

  return { products, benchmark };
}
