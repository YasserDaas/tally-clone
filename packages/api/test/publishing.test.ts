import { describe, expect, it } from "vitest";

import { callerFor, signUpUser } from "./helpers";

const paragraph = (text: string) => ({
	id: "b1",
	type: "paragraph",
	props: {},
	content: [{ type: "text", text, styles: {} }],
	children: []
});

async function newUser() {
	const { headers } = await signUpUser();
	return callerFor(headers);
}

describe("forms: publish and unpublish", () => {
	it("starts as an unpublished draft", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({});
		const fetched = await caller.forms.get({ id: form.id });
		expect(fetched.publishedAt).toBeNull();
		expect(fetched.hasUnpublishedChanges).toBe(false);
	});

	it("snapshots both title and content", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({ title: "Survey" });
		await caller.forms.update({ id: form.id, content: [paragraph("v1")] });

		const published = await caller.forms.publish({ id: form.id });
		expect(published.publishedTitle).toBe("Survey");
		expect(published.publishedContent).toEqual([paragraph("v1")]);
		expect(published.publishedAt).toBeInstanceOf(Date);
		expect(published.hasUnpublishedChanges).toBe(false);

		const fetched = await caller.forms.get({ id: form.id });
		expect(fetched.publishedTitle).toBe("Survey");
		expect(fetched.publishedContent).toEqual([paragraph("v1")]);
		expect((await caller.forms.list())[0]).toMatchObject({
			hasUnpublishedChanges: false
		});
		expect((await caller.forms.list())[0]!.publishedAt).toBeInstanceOf(Date);
	});

	it("keeps later edits as drafts and flags unpublished changes", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({ title: "Survey" });
		await caller.forms.update({ id: form.id, content: [paragraph("v1")] });
		await caller.forms.publish({ id: form.id });

		await caller.forms.update({ id: form.id, title: "Renamed", content: [paragraph("v2")] });

		const fetched = await caller.forms.get({ id: form.id });
		expect(fetched.content).toEqual([paragraph("v2")]);
		expect(fetched.title).toBe("Renamed");
		expect(fetched.publishedContent).toEqual([paragraph("v1")]);
		expect(fetched.publishedTitle).toBe("Survey");
		expect(fetched.hasUnpublishedChanges).toBe(true);
		expect((await caller.forms.list())[0]!.hasUnpublishedChanges).toBe(true);
	});

	it("unpublish clears publishedAt but keeps the snapshot", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({ title: "Survey" });
		await caller.forms.update({ id: form.id, content: [paragraph("v1")] });
		await caller.forms.publish({ id: form.id });
		await caller.forms.update({ id: form.id, content: [paragraph("v2")] });

		const unpublished = await caller.forms.unpublish({ id: form.id });
		expect(unpublished.publishedAt).toBeNull();
		expect(unpublished.hasUnpublishedChanges).toBe(false);
		expect(unpublished.publishedTitle).toBe("Survey");
		expect(unpublished.publishedContent).toEqual([paragraph("v1")]);
	});

	it("publishing again refreshes the snapshot", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({ title: "Survey" });
		await caller.forms.update({ id: form.id, content: [paragraph("v1")] });
		await caller.forms.publish({ id: form.id });
		await caller.forms.update({ id: form.id, title: "Renamed", content: [paragraph("v2")] });

		const again = await caller.forms.publish({ id: form.id });
		expect(again.publishedTitle).toBe("Renamed");
		expect(again.publishedContent).toEqual([paragraph("v2")]);
		expect(again.hasUnpublishedChanges).toBe(false);
	});

	it("does not let user B publish or unpublish user A's Form", async () => {
		const a = await newUser();
		const b = await newUser();
		const form = await a.forms.create({ title: "Mine" });
		await expect(b.forms.publish({ id: form.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(b.forms.unpublish({ id: form.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
		expect((await a.forms.get({ id: form.id })).publishedAt).toBeNull();

		await a.forms.publish({ id: form.id });
		await expect(b.forms.unpublish({ id: form.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
		expect((await a.forms.get({ id: form.id })).publishedAt).toBeInstanceOf(Date);
	});
});

describe("forms: duplicate of a published Form", () => {
	it("is an unpublished draft with no snapshot", async () => {
		const caller = await newUser();
		const form = await caller.forms.create({ title: "Survey" });
		await caller.forms.publish({ id: form.id });

		const copy = await caller.forms.duplicate({ id: form.id });
		expect(copy.publishedAt).toBeNull();
		expect(copy.publishedTitle).toBeNull();
		expect(copy.publishedContent).toBeNull();
		expect(copy.hasUnpublishedChanges).toBe(false);
	});
});

describe("forms: public id prefix guard", () => {
	const prefix = (id: string) => id.slice(0, 8);
	const withPrefix = (p: string, n: number) => `${p}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

	it("create regenerates a uuid whose first 8 characters are already taken", async () => {
		const { headers } = await signUpUser();
		const first = await (await callerFor(headers)).forms.create({});

		const fresh = crypto.randomUUID();
		const queue = [withPrefix(prefix(first.id), 1), fresh];
		const caller = await callerFor(headers, () => queue.shift()!);
		const second = await caller.forms.create({});

		expect(second.id).toBe(fresh);
		expect(queue).toEqual([]);
	});

	it("duplicate regenerates a uuid whose first 8 characters are already taken", async () => {
		const { headers } = await signUpUser();
		const source = await (await callerFor(headers)).forms.create({});

		const fresh = crypto.randomUUID();
		const queue = [withPrefix(prefix(source.id), 2), fresh];
		const caller = await callerFor(headers, () => queue.shift()!);
		const copy = await caller.forms.duplicate({ id: source.id });

		expect(copy.id).toBe(fresh);
		expect(queue).toEqual([]);
	});

	it("concurrent creates drawing the same new prefix still end up with distinct prefixes", async () => {
		const { headers } = await signUpUser();
		const shared = crypto.randomUUID().slice(0, 8);
		const callers = await Promise.all(
			[1, 2].map((n) => {
				const queue = [withPrefix(shared, n), crypto.randomUUID()];
				return callerFor(headers, () => queue.shift()!);
			})
		);

		const created = await Promise.all(callers.map((caller) => caller.forms.create({})));

		expect(prefix(created[0]!.id)).not.toBe(prefix(created[1]!.id));
	});
});
