import { describe, expect, it } from "vitest";

import { callerFor, signUpUser } from "./helpers";

const paragraph = (text: string) => ({
	id: "b1",
	type: "paragraph",
	props: {},
	content: [{ type: "text", text, styles: {} }],
	children: []
});

const shortIdOf = (id: string) => id.slice(0, 8);

async function owner() {
	const { headers } = await signUpUser();
	return callerFor(headers);
}

describe("public.getForm", () => {
	it("returns the published snapshot, not the draft, with no session", async () => {
		const o = await owner();
		const form = await o.forms.create({ title: "Survey" });
		await o.forms.update({ id: form.id, content: [paragraph("v1")] });
		await o.forms.publish({ id: form.id });
		await o.forms.update({ id: form.id, title: "Draft title", content: [paragraph("v2")] });

		const anonymous = await callerFor();
		const result = await anonymous.public.getForm({ shortId: shortIdOf(form.id) });

		expect(result).toEqual({
			status: "open",
			title: "Survey",
			content: [paragraph("v1")]
		});
	});

	it("never exposes the owner or draft fields", async () => {
		const o = await owner();
		const form = await o.forms.create({});
		await o.forms.publish({ id: form.id });
		const result = await (await callerFor()).public.getForm({ shortId: shortIdOf(form.id) });
		expect(Object.keys(result).sort()).toEqual(["content", "status", "title"]);
	});

	it("returns NOT_FOUND for an unknown prefix", async () => {
		const anonymous = await callerFor();
		await expect(anonymous.public.getForm({ shortId: "deadbeef" })).rejects.toMatchObject({
			code: "NOT_FOUND"
		});
	});

	it.each(["", "xyz", "DEADBEEF", "deadbee", "deadbeef0", "dead-bee", "%"])(
		"returns NOT_FOUND for malformed id %j",
		async (shortId) => {
			const anonymous = await callerFor();
			await expect(anonymous.public.getForm({ shortId })).rejects.toMatchObject({
				code: "NOT_FOUND"
			});
		}
	);

	it("returns NOT_FOUND for a Form that was never published", async () => {
		const o = await owner();
		const form = await o.forms.create({});
		const anonymous = await callerFor();
		await expect(anonymous.public.getForm({ shortId: shortIdOf(form.id) })).rejects.toMatchObject({
			code: "NOT_FOUND"
		});
	});

	it("returns closed for an unpublished Form, and open again after republishing", async () => {
		const o = await owner();
		const form = await o.forms.create({ title: "Survey" });
		await o.forms.publish({ id: form.id });
		await o.forms.unpublish({ id: form.id });

		const anonymous = await callerFor();
		const closed = await anonymous.public.getForm({ shortId: shortIdOf(form.id) });
		expect(closed).toEqual({ status: "closed" });

		await o.forms.publish({ id: form.id });
		const reopened = await anonymous.public.getForm({ shortId: shortIdOf(form.id) });
		expect(reopened.status).toBe("open");
	});
});
