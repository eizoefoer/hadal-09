export interface DropProduct {
  readonly slug: string;
  readonly name: string;
  readonly editionSize: number;
  readonly price: {
    readonly amount: number;
    readonly currency: "AUD";
  };
  readonly description: string;
  readonly status: "live" | "sold-out";
}

export interface UrbanFashionDrop {
  readonly id: string;
  readonly label: string;
  readonly season: string;
  readonly products: readonly DropProduct[];
}

/**
 * Canonical, server-owned catalogue data for the BLOCK09 launch experience.
 * Keeping this independent of the route makes it reusable by server-rendered
 * pages without introducing a database for a single immutable launch product.
 */
export const urbanFashionDrop = {
  id: "drop-01",
  label: "DROP 01",
  season: "2026",
  products: [
    {
      slug: "volt-runner-night-shift",
      name: "VOLT RUNNER — NIGHT SHIFT",
      editionSize: 90,
      price: { amount: 290, currency: "AUD" },
      description:
        "Layered technical mesh. Sculpted city sole. Acid signal detailing.",
      status: "live",
    },
  ],
} as const satisfies UrbanFashionDrop;
