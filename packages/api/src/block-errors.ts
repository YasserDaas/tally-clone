/** Per-block validation errors, carried as the `cause` of a BAD_REQUEST and exposed as `data.blockErrors`. */
export class BlockErrors extends Error {
	constructor(readonly errors: Record<string, string>) {
		super("Some answers are invalid");
	}
}
