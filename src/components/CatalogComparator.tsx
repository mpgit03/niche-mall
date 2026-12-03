"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogSearchResult } from "@/server/repositories/catalog.repo";

const STYLE_CHIPS = [
  { label: "ALL", value: "All" },
  { label: "DENIM-FADE-BAGGY", value: "denim-fade-baggy" },
  { label: "OVERSIZED-ACID-TEE", value: "oversized-acid-tee" },
] as const;

type StyleChipValue = (typeof STYLE_CHIPS)[number]["value"];

interface CatalogComparatorProps {
  initialData: CatalogSearchResult;
}

function formatInr(amount: number): string {
  return `INR ${new Intl.NumberFormat("en-IN").format(amount)}`;
}

function formatDeltaBadge(priceInr: number, streetPriceInr: number): string {
  const diff = priceInr - streetPriceInr;
  if (diff === 0) {
    return "0 BAZAAR DELTA";
  }
  const absFormatted = new Intl.NumberFormat("en-IN").format(Math.abs(diff));
  return diff > 0
    ? `+INR ${absFormatted} VS BAZAAR`
    : `-INR ${absFormatted} VS BAZAAR`;
}

export function CatalogComparator({ initialData }: CatalogComparatorProps) {
  const [query, setQuery] = useState("");
  const [selectedChip, setSelectedChip] = useState<StyleChipValue>("All");
  const [data, setData] = useState<CatalogSearchResult>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasInteracted = useRef(false);

  useEffect(() => {
    if (!hasInteracted.current) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams();
        if (query.trim()) {
          params.set("q", query.trim());
        }
        if (selectedChip !== "All") {
          params.set("category", selectedChip);
        }

        const qs = params.toString();
        const url = qs ? `/api/compare?${qs}` : "/api/compare";
        const response = await fetch(url, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const payload = (await response.json()) as CatalogSearchResult;
        setData(payload);
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          return;
        }
        setErrorMessage("FAILED TO REFRESH CATALOG RESULTS.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedChip]);

  const storeBenchmarks = useMemo(() => {
    if (!data.benchmark) {
      return [];
    }

    const streetPrice = data.benchmark.typicalStreetPriceInr;
    const byStore = new Map<
      string,
      {
        storeName: string;
        storeSlug: string;
        minPrice: number;
        maxPrice: number;
      }
    >();

    for (const product of data.products) {
      const existing = byStore.get(product.store.id);
      if (!existing) {
        byStore.set(product.store.id, {
          storeName: product.store.name,
          storeSlug: product.store.slug,
          minPrice: product.priceInr,
          maxPrice: product.priceInr,
        });
      } else {
        existing.minPrice = Math.min(existing.minPrice, product.priceInr);
        existing.maxPrice = Math.max(existing.maxPrice, product.priceInr);
      }
    }

    return Array.from(byStore.values()).map((entry) => {
      const minDelta = entry.minPrice - streetPrice;
      const maxDelta = entry.maxPrice - streetPrice;
      const minAbs = new Intl.NumberFormat("en-IN").format(Math.abs(minDelta));
      const maxAbs = new Intl.NumberFormat("en-IN").format(Math.abs(maxDelta));
      const deltaLabel =
        minDelta === maxDelta
          ? `${minDelta >= 0 ? "+" : "-"}INR ${minAbs}`
          : `+INR ${minAbs} TO +INR ${maxAbs}`;
      const priceLabel =
        entry.minPrice === entry.maxPrice
          ? formatInr(entry.minPrice)
          : `${formatInr(entry.minPrice)} - ${formatInr(entry.maxPrice)}`;

      return {
        ...entry,
        priceLabel,
        deltaLabel,
      };
    });
  }, [data.benchmark, data.products]);

  function handleQueryChange(nextValue: string) {
    hasInteracted.current = true;
    setQuery(nextValue);
  }

  function handleChipSelect(chip: StyleChipValue) {
    hasInteracted.current = true;
    setSelectedChip(chip);
  }

  function handleReset() {
    hasInteracted.current = true;
    setQuery("");
    setSelectedChip("All");
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0A]">
      <header className="border-b border-[#0A0A0A] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#0A0A0A]">
                NICHEMALL // INDEX 01
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#0A0A0A] uppercase sm:text-3xl">
                Directory &amp; Bazaar Price Comparator
              </h1>
            </div>

            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#0A0A0A]">
              {isLoading ? (
                <span className="inline-block border border-[#0A0A0A] bg-[#F5F5F5] px-3 py-1.5">
                  SYNCING INDEX...
                </span>
              ) : (
                <span className="inline-block border border-[#E5E5E5] bg-[#FFFFFF] px-3 py-1.5">
                  {String(data.products.length).padStart(2, "0")}{" "}
                  {data.products.length === 1 ? "ITEM" : "ITEMS"}
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-xl">
              <label htmlFor="catalog-search" className="sr-only">
                Search products, fabrics, stores, or style tags
              </label>
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder="SEARCH ITEM, FABRIC, STORE, OR STYLE TAG..."
                className="w-full rounded-none border border-[#0A0A0A] bg-[#FFFFFF] px-4 py-3 pr-20 font-mono text-xs uppercase tracking-[0.1em] text-[#0A0A0A] placeholder:text-[#737373] focus:bg-[#F5F5F5] focus:outline-none"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleQueryChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-none border border-[#E5E5E5] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#F5F5F5]"
                >
                  CLEAR
                </button>
              )}
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Quick style filters"
            >
              <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#737373]">
                STYLE TAG:
              </span>
              {STYLE_CHIPS.map((chip) => {
                const isActive = selectedChip === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => handleChipSelect(chip.value)}
                    aria-pressed={isActive}
                    className={`rounded-none border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      isActive
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                        : "border-[#E5E5E5] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {errorMessage && (
          <div className="mb-6 rounded-none border border-[#0A0A0A] bg-[#F5F5F5] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#0A0A0A]">
            {errorMessage}
          </div>
        )}

        {data.benchmark && (
          <section
            aria-label="Local Bazaar Reference"
            className="mb-8 rounded-none border-2 border-[#0A0A0A] bg-[#FFFFFF]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0A0A0A] bg-[#0A0A0A] px-5 py-2.5 text-[#FFFFFF]">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]">
                LOCAL BAZAAR REFERENCE BENCHMARK
              </span>
              <span className="border border-[#FFFFFF]/40 px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em]">
                {data.benchmark.styleTag}
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#E5E5E5] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              <div className="p-5 lg:col-span-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#737373]">
                  TYPICAL STREET PRICE
                </p>
                <p className="mt-1.5 font-mono text-3xl font-semibold tracking-tight text-[#0A0A0A]">
                  {formatInr(data.benchmark.typicalStreetPriceInr)}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#0A0A0A]">
                  {data.benchmark.marketHint}
                </p>
              </div>

              <div className="bg-[#F5F5F5] p-5 lg:col-span-7">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#737373]">
                  STORE DELTA COMPARISON
                </p>
                {storeBenchmarks.length > 0 ? (
                  <div className="mt-3 divide-y divide-[#E5E5E5] border border-[#E5E5E5] bg-[#FFFFFF]">
                    {storeBenchmarks.map((entry) => (
                      <div
                        key={entry.storeSlug}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#0A0A0A]">
                            {entry.storeName}
                          </span>
                          <span className="font-mono text-xs text-[#737373]">
                            {entry.priceLabel}
                          </span>
                        </div>
                        <span className="border border-[#0A0A0A] bg-[#0A0A0A] px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FFFFFF]">
                          {entry.deltaLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-[#737373]">
                    NO ACTIVE STORE LISTINGS TO COMPARE.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {data.products.length === 0 ? (
          <div className="rounded-none border border-[#0A0A0A] bg-[#F5F5F5] px-6 py-16 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#0A0A0A]">
              NO MATCHING LISTINGS FOUND
            </p>
            <p className="mt-2 text-sm text-[#525252]">
              Adjust your search terms or reset to the full directory index.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-6 rounded-none border border-[#0A0A0A] bg-[#0A0A0A] px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[#FFFFFF] transition-colors hover:bg-[#FFFFFF] hover:text-[#0A0A0A]"
            >
              RESET FILTERS
            </button>
          </div>
        ) : (
          <section aria-label="Store comparison grid">
            <div className="grid grid-cols-1 border-t border-l border-[#E5E5E5] md:grid-cols-2 lg:grid-cols-3">
              {data.products.map((product) => {
                const deltaLabel = data.benchmark
                  ? formatDeltaBadge(
                      product.priceInr,
                      data.benchmark.typicalStreetPriceInr
                    )
                  : null;

                return (
                  <article
                    key={product.id}
                    className="flex flex-col justify-between rounded-none border-r border-b border-[#E5E5E5] bg-[#FFFFFF] transition-colors hover:bg-[#F5F5F5]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E5E5] px-5 py-3">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]">
                          {product.store.name}
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#525252]">
                          SHIPPING: {product.store.shippingDays}D
                        </span>
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-base font-medium leading-snug text-[#0A0A0A]">
                            {product.title}
                          </h3>
                          {!product.inStock && (
                            <span className="shrink-0 rounded-none border border-[#0A0A0A] bg-[#F5F5F5] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0A0A0A]">
                              SOLD OUT
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-none border border-[#E5E5E5] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0A0A0A]">
                            STYLE TAG: {product.styleTag}
                          </span>
                          <span className="rounded-none border border-[#E5E5E5] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#525252]">
                            {product.category}
                          </span>
                        </div>

                        <dl className="mt-5 space-y-4 border-t border-[#E5E5E5] pt-4">
                          <div>
                            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#737373]">
                              FABRIC SPEC
                            </dt>
                            <dd className="mt-1 text-sm text-[#0A0A0A]">
                              {product.fabric}
                            </dd>
                          </div>

                          <div>
                            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#737373]">
                              SIZES
                            </dt>
                            <dd className="mt-1.5 flex flex-wrap gap-1.5">
                              {product.sizes.map((size) => (
                                <span
                                  key={size}
                                  className="inline-flex min-w-[2.25rem] items-center justify-center rounded-none border border-[#E5E5E5] bg-[#FFFFFF] px-2 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0A0A0A]"
                                >
                                  {size}
                                </span>
                              ))}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <div className="border-t border-[#E5E5E5] px-5 py-4">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="font-mono text-lg font-semibold uppercase tracking-[0.06em] text-[#0A0A0A]">
                            {formatInr(product.priceInr)}
                          </p>
                          {deltaLabel && (
                            <span className="mt-1.5 inline-block rounded-none border border-[#0A0A0A] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#0A0A0A]">
                              {deltaLabel}
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/store/${product.store.slug}`}
                          className="inline-flex shrink-0 items-center justify-center rounded-none border border-[#0A0A0A] bg-[#0A0A0A] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFFFFF] transition-colors hover:bg-[#FFFFFF] hover:text-[#0A0A0A]"
                        >
                          Enter Storefront
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
