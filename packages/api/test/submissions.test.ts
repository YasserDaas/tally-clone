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

describe("submissions.list", () => {
	it("returns columns from the snapshot, not the draft", async () => {
		const { owner, form, shortId } = await publishedForm();
		await owner.forms.update({
			id: form.id,
			content: [textField("draftOnly", "shortAnswer"), ...content]
		});
		await (await callerFor()).submissions.create({ shortId, answers: { name: "Ada" } });

		const { fields } = await owner.submissions.list({ formId: form.id });
		expect(fields).toEqual([
			{ id: "name", label: "name", type: "shortAnswer" },
			{ id: "mail", label: "mail", type: "email" },
			{ id: "age", label: "age", type: "number" },
			{ id: "plan", label: "plan", type: "multipleChoice" },
			{ id: "tags", label: "tags", type: "checkboxes" }
		]);
	});

	it("returns no columns for a Form that was never published", async () => {
		const { headers } = await signUpUser();
		const owner = await callerFor(headers);
		const form = await owner.forms.create({});
		expect(await owner.submissions.list({ formId: form.id })).toEqual({ fields: [], submissions: [] });
	});

	it("returns Submissions newest first with their answers", async () => {
		const { owner, form, shortId } = await publishedForm();
		const anonymous = await callerFor();
		await anonymous.submissions.create({ shortId, answers: { name: "first" } });
		await anonymous.submissions.create({ shortId, answers: { name: "second", tags: ["a", "b"] } });
		await anonymous.submissions.create({ shortId, answers: { name: "third" } });

		const { submissions: list } = await owner.submissions.list({ formId: form.id });
		expect(list.map((s) => s.answers.name)).toEqual(["third", "second", "first"]);
		expect(list[1]!.answers.tags).toEqual(["a", "b"]);
		expect(list[0]!.createdAt).toBeInstanceOf(Date);
		expect(list[0]!.id).toEqual(expect.any(String));
	});

	it("drops the column of a Field block removed from the snapshot", async () => {
		const { owner, form, shortId } = await publishedForm();
		await (await callerFor()).submissions.create({ shortId, answers: { name: "Ada", plan: "pro" } });
		await owner.forms.update({ id: form.id, content: [textField("name", "shortAnswer", true)] });
		await owner.forms.publish({ id: form.id });

		const result = await owner.submissions.list({ formId: form.id });
		expect(result.fields.map((f) => f.id)).toEqual(["name"]);
	});

	it("does not let another user list the Submissions", async () => {
		const { form } = await publishedForm();
		const { headers } = await signUpUser();
		const other = await callerFor(headers);
		await expect(other.submissions.list({ formId: form.id })).rejects.toMatchObject({
			code: "NOT_FOUND"
		});
	});

	it("requires a session", async () => {
		const { form } = await publishedForm();
		await expect((await callerFor()).submissions.list({ formId: form.id })).rejects.toMatchObject({
			code: "UNAUTHORIZED"
		});
	});
});

describe("submissions.delete", () => {
	async function withSubmission() {
		const published = await publishedForm();
		const anonymous = await callerFor();
		await anonymous.submissions.create({ shortId: published.shortId, answers: { name: "Ada" } });
		await anonymous.submissions.create({ shortId: published.shortId, answers: { name: "Bob" } });
		const { submissions: rows } = await published.owner.submissions.list({ formId: published.form.id });
		return { ...published, submissionId: rows[0]!.id };
	}

	it("deletes one Submission of the owner's Form", async () => {
		const { owner, form, submissionId } = await withSubmission();
		await owner.submissions.delete({ id: submissionId });
		const rows = await rowsOf(form.id);
		expect(rows).toHaveLength(1);
		expect(rows[0]!.id).not.toBe(submissionId);
	});

	it("does not let another user delete it", async () => {
		const { form, submissionId } = await withSubmission();
		const { headers } = await signUpUser();
		const other = await callerFor(headers);
		await expect(other.submissions.delete({ id: submissionId })).rejects.toMatchObject({
			code: "NOT_FOUND"
		});
		expect(await rowsOf(form.id)).toHaveLength(2);
	});

	it("fails for an unknown Submission", async () => {
		const { owner } = await withSubmission();
		await expect(
			owner.submissions.delete({ id: "00000000-0000-4000-8000-000000000000" })
		).rejects.toMatchObject({ code: "NOT_FOUND" });
	});

	it("requires a session", async () => {
		const { submissionId } = await withSubmission();
		await expect((await callerFor()).submissions.delete({ id: submissionId })).rejects.toMatchObject({
			code: "UNAUTHORIZED"
		});
	});
});

describe("forms.list submission counts", () => {
	it("counts each Form's own Submissions", async () => {
		const { owner, form, shortId } = await publishedForm();
		const empty = await owner.forms.create({ title: "Empty" });
		const anonymous = await callerFor();
		await anonymous.submissions.create({ shortId, answers: { name: "a" } });
		await anonymous.submissions.create({ shortId, answers: { name: "b" } });

		const list = await owner.forms.list();
		expect(list.find((f) => f.id === form.id)!.submissionCount).toBe(2);
		expect(list.find((f) => f.id === empty.id)!.submissionCount).toBe(0);
	});
});
