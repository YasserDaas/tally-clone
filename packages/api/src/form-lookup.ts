import type { Database } from "@tally-clone/db";
import { forms } from "@tally-clone/db/schema/forms";
import { between } from "drizzle-orm";

/** The public id of a Form: the first 8 hex characters of its uuid (ADR-0004). */
export const SHORT_ID_PATTERN = /^[0-9a-f]{8}$/;

/** Matches every uuid that starts with `prefix`, as a range on the primary key (uses its index). */
export function idPrefixRange(prefix: string) {
	return between(
		forms.id,
		`${prefix}-0000-0000-0000-000000000000`,
		`${prefix}-ffff-ffff-ffff-ffffffffffff`
	);
}

/**
 * Resolves a Form by its public id. Returns null for a malformed id without querying, and for an
 * unknown one. The Public link and `submissions.create` both resolve Forms through this.
 */
export async function findFormByShortId(db: Database, shortId: string) {
	if (!SHORT_ID_PATTERN.test(shortId)) return null;
	const [form] = await db.select().from(forms).where(idPrefixRange(shortId)).limit(1);
	return form ?? null;
}
