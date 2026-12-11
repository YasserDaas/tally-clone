import { submissions } from "@tally-clone/db/schema/submissions";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { callerFor, db, signUpUser } from "./helpers";

const textField = (id: string, type: string, required = false) => ({
	id,
	type,
	props: { placeholder: "", required },
	content: [{ type: "text", text: id, styles: {} }],
	children: []
});
const choiceField = (id: string, type: string, options: string[], required = false) => ({
	id,
	type,
	props: {
		options: JSON.stringify(options),
		required,
		...(type === "dropdown" ? { placeholder: "" } : {})
	},
	content: [{ type: "text", text: id, styles: {} }],
	children: []
});

const content = [
	textField("name", "shortAnswer", true),
	textField("mail", "email"),
	textField("age", "number"),
	choiceField("plan", "multipleChoice", ["free", "pro"]),
	choiceField("tags", "checkboxes", ["a", "b", "c"])
];

const shortIdOf = (id: string) => id.slice(0, 8);

async function publishedForm() {
	const { headers } = await signUpUser();
	const owner = await callerFor(headers);
	const form = await owner.forms.create({ title: "Survey" });
	await owner.forms.update({ id: form.id, content });
	await owner.forms.publish({ id: form.id });
	return { owner, form, shortId: shortIdOf(form.id) };
}

const rowsOf = (formId: string) => db.select().from(submissions).where(eq(submissions.formId, formId));

describe("submissions.create", () => {
	it("stores a valid submission keyed by block id, with no session", async () => {
		const { form, shortId } = await publishedForm();
		const anonymous = await callerFor();
		const answers = { name: "Ada", mail: "ada@example.com", plan: "pro", tags: ["a", "c"] };

		await anonymous.submissions.create({ shortId, answers });

		const rows = await rowsOf(form.id);
		expect(rows).toHaveLength(1);
		expect(rows[0]!.answers).toEqual(answers);
		expect(rows[0]!.createdAt).toBeInstanceOf(Date);
	});

	it("lets the same respondent submit twice", async () => {
		const { form, shortId } = await publishedForm();
		const anonymous = await callerFor();
		await anonymous.submissions.create({ shortId, answers: { name: "Ada" } });
		await anonymous.submissions.create({ shortId, answers: { name: "Ada" } });
		expect(await rowsOf(form.id)).toHaveLength(2);
	});

	const rejects = async (answers: Record<string, string | string[]>, errors: Record<string, string>) => {
		const { form, shortId } = await publishedForm();
		const anonymous = await callerFor();
		await expect(anonymous.submissions.create({ shortId, answers })).rejects.toMatchObject({
			code: "BAD_REQUEST",
			cause: { errors }
		});
		expect(await rowsOf(form.id)).toHaveLength(0);
	};

	it("rejects a missing required answer", () => rejects({}, { name: "This field is required" }));
	it("rejects a bad email", () =>
		rejects({ name: "Ada", mail: "nope" }, { mail: "Enter a valid email address" }));
	it("rejects a bad number", () => rejects({ name: "Ada", age: "abc" }, { age: "Enter a valid number" }));
	it("rejects an unknown Option", () =>
		rejects({ name: "Ada", plan: "enterprise" }, { plan: "Choose one of the options" }));
	it("rejects checkbox answers outside the Options", () =>
		rejects({ name: "Ada", tags: ["a", "z"] }, { tags: "Choose only from the options" }));
	it("rejects an unknown block id", () =>
		rejects({ name: "Ada", ghost: "boo" }, { ghost: "Unknown field" }));
	it("rejects an oversized answer (zod caps it before validation)", async () => {
		const { form, shortId } = await publishedForm();
		const anonymous = await callerFor();
		await expect(
			anonymous.submissions.create({ shortId, answers: { name: "x".repeat(10_001) } })
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(await rowsOf(form.id)).toHaveLength(0);
	});

	it("validates against the published snapshot, not the draft", async () => {
		const { owner, form, shortId } = await publishedForm();
		await owner.forms.update({ id: form.id, content: [textField("other", "shortAnswer", true)] });
		const anonymous = await callerFor();
		await anonymous.submissions.create({ shortId, answers: { name: "Ada" } });
		expect(await rowsOf(form.id)).toHaveLength(1);
	});

	it("fails for an unpublished Form", async () => {
		const { owner, form, shortId } = await publishedForm();
		await owner.forms.unpublish({ id: form.id });
		const anonymous = await callerFor();
		await expect(
			anonymous.submissions.create({ shortId, answers: { name: "Ada" } })
		).rejects.toMatchObject({ code: "NOT_FOUND" });
		expect(await rowsOf(form.id)).toHaveLength(0);
	});

	it("fails for a never-published, unknown or malformed Form", async () => {
		const { headers } = await signUpUser();
		const draft = await (await callerFor(headers)).forms.create({});
		const anonymous = await callerFor();
		for (const shortId of [shortIdOf(draft.id), "deadbeef", "nope"]) {
			await expect(anonymous.submissions.create({ shortId, answers: {} })).rejects.toMatchObject({
				code: "NOT_FOUND"
			});
		}
	});

	it("deleting the Form deletes its Submissions", async () => {
		const { owner, form, shortId } = await publishedForm();
		await (await callerFor()).submissions.create({ shortId, answers: { name: "Ada" } });
		await owner.forms.delete({ id: form.id });
		expect(await rowsOf(form.id)).toHaveLength(0);
	});
});
