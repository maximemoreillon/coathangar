import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  unique,
} from "drizzle-orm/pg-core";
import { type AnyPgColumn } from "drizzle-orm/pg-core";

export const garmentsTable = pgTable("garments", {
  id: serial().primaryKey(),
  name: text().notNull().default("Unnnamed garment"),
  description: text().default(""),
  image: text(),
  color: text(),
  brand: text(),
  comment: text(),
  type: text(),
  size: text(),
  quantity: integer().notNull().default(1),
  rating: integer(),
  condition: integer().notNull().default(100),
  // true = generic type definition; false = specific physical item
  is_generic: boolean().notNull().default(false),
  hidden: boolean().notNull().default(false),
  // For items: the template they instantiate. Templates are top-level and never have a parent.
  parent_id: integer().references((): AnyPgColumn => garmentsTable.id, {
    onDelete: "set null",
  }),
  user_id: text(),
});

export const outfitsTable = pgTable("outfits", {
  id: serial().primaryKey(),
  image: text(),
  description: text().default(""),
  comment: text(),
  rating: integer(),
  user_id: text(),
});

export const outfitGarmentsTable = pgTable(
  "outfit_garments",
  {
    id: serial().primaryKey(),
    outfit_id: integer()
      .notNull()
      .references(() => outfitsTable.id, { onDelete: "cascade" }),
    garment_id: integer()
      .notNull()
      .references(() => garmentsTable.id, { onDelete: "cascade" }),
  },
  (table) => [unique().on(table.outfit_id, table.garment_id)],
);
