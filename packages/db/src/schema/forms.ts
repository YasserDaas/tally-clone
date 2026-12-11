import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { user } from "./auth";

export const forms = pgTable(
	"forms",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		ownerId: text("owner_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		title: text("title").notNull(),
		// BlockNote block array, validated by `formContentSchema` in packages/api (ADR-0002).
		content: jsonb("content")
			.$type<unknown[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		// Snapshot served on the Public link (ADR-0004). `publishedAt` null means unpublished.
		publishedTitle: text("published_title"),
		publishedContent: jsonb("published_content").$type<unknown[]>(),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		index("forms_owner_id_idx").on(table.ownerId),
		// The public id is the uuid's first 8 hex characters (ADR-0004); no two Forms may share one.
		uniqueIndex("forms_id_prefix_idx").using("btree", sql`left(${table.id}::text, 8)`)
	]
);
