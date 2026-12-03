import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and configure your PostgreSQL connection string."
  );
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const STORES = [
  {
    slug: "khadra-loom",
    name: "Khadra Loom",
    tagline: "Hand-dyed street silhouettes from Jaipur & Delhi",
    primaryColor: "#D94F2B",
    bgColor: "#FDF6EE",
    shippingDays: 4,
  },
  {
    slug: "paharganj-press",
    name: "Paharganj Press",
    tagline: "Heavyweight acid-wash tees & bootleg graphics",
    primaryColor: "#5B21B6",
    bgColor: "#F5F3FF",
    shippingDays: 3,
  },
  {
    slug: "deccan-selvedge",
    name: "Deccan Selvedge",
    tagline: "Small-batch baggy denim & utility workwear",
    primaryColor: "#1D4ED8",
    bgColor: "#EFF6FF",
    shippingDays: 5,
  },
  {
    slug: "bandra-archive",
    name: "Bandra Archive",
    tagline: "Boxy coastal cuts & sun-faded jersey staples",
    primaryColor: "#0F766E",
    bgColor: "#F0FDFA",
    shippingDays: 2,
  },
] as const;

const PRODUCTS = [
  {
    storeSlug: "khadra-loom",
    title: "Jaipur Sun-Bleached Baggy Jeans",
    category: "Denim",
    styleTag: "denim-fade-baggy",
    priceInr: 2499,
    fabric: "13oz Cotton Twill Denim",
    sizes: ["28", "30", "32", "34"],
    inStock: true,
  },
  {
    storeSlug: "khadra-loom",
    title: "Charcoal Mineral Acid Oversized Tee",
    category: "T-Shirts",
    styleTag: "oversized-acid-tee",
    priceInr: 1199,
    fabric: "260gsm Combed Loopknit Cotton",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
  },
  {
    storeSlug: "khadra-loom",
    title: "Terracotta Enzyme-Wash Boxy Tee",
    category: "T-Shirts",
    styleTag: "oversized-acid-tee",
    priceInr: 1299,
    fabric: "240gsm Organic Single Jersey",
    sizes: ["S", "M", "L"],
    inStock: true,
  },
  {
    storeSlug: "paharganj-press",
    title: "Midnight Bootleg Acid Drop-Shoulder Tee",
    category: "T-Shirts",
    styleTag: "oversized-acid-tee",
    priceInr: 1399,
    fabric: "280gsm Heavyweight Cotton",
    sizes: ["M", "L", "XL"],
    inStock: true,
  },
  {
    storeSlug: "paharganj-press",
    title: "Washed Slate Chalk-Print Oversized Tee",
    category: "T-Shirts",
    styleTag: "oversized-acid-tee",
    priceInr: 1249,
    fabric: "250gsm Acid-Washed Jersey",
    sizes: ["S", "M", "L", "XL"],
    inStock: false,
  },
  {
    storeSlug: "paharganj-press",
    title: "Old Delhi Whiskered Wide-Leg Denim",
    category: "Denim",
    styleTag: "denim-fade-baggy",
    priceInr: 2699,
    fabric: "14oz Vintage Stone-Washed Denim",
    sizes: ["28", "30", "32", "34", "36"],
    inStock: true,
  },
  {
    storeSlug: "deccan-selvedge",
    title: "Indigo Ice-Fade Carpenter Baggy Jeans",
    category: "Denim",
    styleTag: "denim-fade-baggy",
    priceInr: 3199,
    fabric: "14.5oz Raw-Dyed Selvedge Denim",
    sizes: ["28", "30", "32", "34"],
    inStock: true,
  },
  {
    storeSlug: "deccan-selvedge",
    title: "Mud-Tint Loose Skater Denim",
    category: "Denim",
    styleTag: "denim-fade-baggy",
    priceInr: 2899,
    fabric: "13.5oz Rigid Cotton Denim",
    sizes: ["30", "32", "34"],
    inStock: true,
  },
  {
    storeSlug: "bandra-archive",
    title: "Sea-Salt Faded Wide-Leg Denim",
    category: "Denim",
    styleTag: "denim-fade-baggy",
    priceInr: 2799,
    fabric: "12.5oz Softened Summer Denim",
    sizes: ["28", "30", "32", "34"],
    inStock: true,
  },
  {
    storeSlug: "bandra-archive",
    title: "Monsoon Ash Acid-Wash Boxy Tee",
    category: "T-Shirts",
    styleTag: "oversized-acid-tee",
    priceInr: 1499,
    fabric: "270gsm Enzyme-Treated Jersey",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
  },
] as const;

const BENCHMARKS = [
  {
    styleTag: "denim-fade-baggy",
    typicalStreetPriceInr: 750,
    marketHint:
      "Sarojini Nagar & Sunday Chor Bazaar vintage denim racks (bargained export surplus)",
  },
  {
    styleTag: "oversized-acid-tee",
    typicalStreetPriceInr: 350,
    marketHint:
      "Sarojini Nagar Lane 4 & Janpath export-reject boxy graphic tee stalls",
  },
] as const;

async function main() {
  const storeIdBySlug = new Map<string, string>();

  for (const store of STORES) {
    const upserted = await prisma.store.upsert({
      where: { slug: store.slug },
      update: {
        name: store.name,
        tagline: store.tagline,
        primaryColor: store.primaryColor,
        bgColor: store.bgColor,
        shippingDays: store.shippingDays,
      },
      create: store,
    });
    storeIdBySlug.set(upserted.slug, upserted.id);
  }

  const seededStoreIds = Array.from(storeIdBySlug.values());

  await prisma.$transaction(async (tx) => {
    await tx.product.deleteMany({
      where: { storeId: { in: seededStoreIds } },
    });

    await tx.product.createMany({
      data: PRODUCTS.map(({ storeSlug, sizes, ...product }) => {
        const storeId = storeIdBySlug.get(storeSlug);
        if (!storeId) {
          throw new Error(`Missing seeded store for slug: ${storeSlug}`);
        }
        return {
          ...product,
          storeId,
          sizes: [...sizes],
        };
      }),
    });
  });

  for (const benchmark of BENCHMARKS) {
    await prisma.bazaarBenchmark.upsert({
      where: { styleTag: benchmark.styleTag },
      update: {
        typicalStreetPriceInr: benchmark.typicalStreetPriceInr,
        marketHint: benchmark.marketHint,
      },
      create: benchmark,
    });
  }

  console.log(
    `Seeded ${STORES.length} stores, ${PRODUCTS.length} products, and ${BENCHMARKS.length} bazaar benchmarks.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
