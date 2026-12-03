import { Suspense } from "react";
import { CatalogComparator } from "@/components/CatalogComparator";
import { searchCatalogWithBenchmark } from "@/server/repositories/catalog.repo";

async function InitialCatalog() {
  const initialData = await searchCatalogWithBenchmark();
  return <CatalogComparator initialData={initialData} />;
}

function CatalogFallback() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-36 animate-pulse rounded-none border border-[#E5E5E5] bg-[#F5F5F5]" />
        <div className="grid grid-cols-1 border-t border-l border-[#E5E5E5] md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-none border-r border-b border-[#E5E5E5] bg-[#F5F5F5]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <InitialCatalog />
    </Suspense>
  );
}
