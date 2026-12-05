import { garmentsTable } from "@/db/schema";
import { alias } from "drizzle-orm/pg-core";

// Fields a child garment inherits from its parent template.
// Intentional: when the template has a value, it wins over the garment's own,
// even if the garment stores one. The garment's stored values are kept as a
// fallback for when the template is unlinked or deleted. Filters in
// lib/garments.ts follow the same rule.
export const INHERITED_FIELDS = ["type", "brand", "color", "size"] as const;

export const parentTable = alias(garmentsTable, "parent");

type Garment = typeof garmentsTable.$inferSelect;

export function resolveInheritance(garment: Garment, parent: Garment | null): Garment {
  if (!garment.parent_id || !parent) return garment;
  const overrides = Object.fromEntries(
    INHERITED_FIELDS.filter((f) => parent[f] !== null && parent[f] !== "").map((f) => [f, parent[f]])
  ) as Pick<Garment, (typeof INHERITED_FIELDS)[number]>;
  return { ...garment, ...overrides };
}
