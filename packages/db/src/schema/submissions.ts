import { index, jsonb, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

import { forms } from "./forms";

export const submissions = pgTable(
	"submissions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		formId: uuid("form_id")
			.notNull()
			.references(() => forms.id, { onDelete: "cascade" }),
		// Answers keyed by block id (ADR-0002, ADR-0004): string, or string[] for checkboxes.
		answers: jsonb("answers").$type<Record<string, string | string[]>>().notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [index("submissions_form_id_created_at_idx").on(table.formId, table.createdAt)]
);
