import { describe, expect, it } from "vitest";

import { callerFor, signUpUser } from "./helpers";

const paragraph = {
  id: "b1",
  type: "paragraph",
  props: {},
  content: [{ type: "text", text: "Hello", styles: {} }],
  children: [],
};

async function newUser() {
  const { headers } = await signUpUser();
  return callerFor(headers);
}

describe("forms: create, get, list", () => {
  it("creates an untitled empty Form that the owner can get and list", async () => {
    const caller = await newUser();
    const created = await caller.forms.create({});
    expect(created.title).toBe("Untitled form");
    expect(created.content).toEqual([]);

    const fetched = await caller.forms.get({ id: created.id });
    expect(fetched.id).toBe(created.id);

    const list = await caller.forms.list();
    expect(list.map((f) => f.id)).toEqual([created.id]);
    expect(list[0]).toMatchObject({ title: "Untitled form" });
    expect(list[0]!.updatedAt).toBeInstanceOf(Date);
  });

  it("lists the most recently edited Form first", async () => {
    const caller = await newUser();
    const a = await caller.forms.create({ title: "A" });
    const b = await caller.forms.create({ title: "B" });
    await caller.forms.update({ id: a.id, title: "A2" });
    expect((await caller.forms.list()).map((f) => f.id)).toEqual([a.id, b.id]);
  });
});

describe("forms: update", () => {
  it("updates title and content, and bumps updatedAt", async () => {
    const caller = await newUser();
    const created = await caller.forms.create({ title: "Old" });
    const updated = await caller.forms.update({
      id: created.id,
      title: "New",
      content: [paragraph],
    });
    expect(updated.title).toBe("New");
    expect(updated.content).toEqual([paragraph]);
    expect(updated.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
    expect((await caller.forms.get({ id: created.id })).content).toEqual([paragraph]);
  });

  it("updates only the title and leaves content alone", async () => {
    const caller = await newUser();
    const created = await caller.forms.create({});
    await caller.forms.update({ id: created.id, content: [paragraph] });
    const updated = await caller.forms.update({ id: created.id, title: "Only title" });
    expect(updated.content).toEqual([paragraph]);
  });

  it("rejects an update with neither title nor content", async () => {
    const caller = await newUser();
    const created = await caller.forms.create({});
    await expect(caller.forms.update({ id: created.id })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });
});

describe("forms: content validation", () => {
  it("accepts built-in blocks and valid Field blocks", async () => {
    const caller = await newUser();
    const f = await caller.forms.create({});
    const content = [
      { id: "h", type: "heading", props: { level: 2 }, content: [], children: [] },
      paragraph,
      {
        id: "f1",
        type: "shortAnswer",
        props: { placeholder: "Your name", required: true },
        content: [{ type: "text", text: "Name", styles: {} }],
        children: [],
      },
      {
        id: "f2",
        type: "multipleChoice",
        props: { required: false, options: JSON.stringify(["A", "B"]) },
        content: [{ type: "text", text: "Pick", styles: {} }],
        children: [],
      },
    ];
    const updated = await caller.forms.update({ id: f.id, content });
    expect(updated.content).toEqual(content);
  });

  it.each([
    ["an unknown block type", { id: "x", type: "bogus", props: {}, content: [], children: [] }],
    ["a block without an id", { type: "paragraph", props: {}, content: [], children: [] }],
    [
      "a Field block with a non-boolean required",
      { id: "x", type: "email", props: { required: "yes" }, content: [], children: [] },
    ],
    [
      "a Field block with an unknown prop",
      { id: "x", type: "number", props: { required: true, evil: 1 }, content: [], children: [] },
    ],
    [
      "a choice Field block whose options are not a string array",
      { id: "x", type: "dropdown", props: { required: true, options: "[1,2]" }, content: [], children: [] },
    ],
    [
      "a Field block with children",
      { id: "x", type: "longAnswer", props: { required: true }, content: [], children: [paragraph] },
    ],
  ])("rejects %s on update", async (_name, block) => {
    const caller = await newUser();
    const f = await caller.forms.create({});
    await expect(caller.forms.update({ id: f.id, content: [block] as never })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect((await caller.forms.get({ id: f.id })).content).toEqual([]);
  });

  it("rejects content that is not an array", async () => {
    const caller = await newUser();
    const f = await caller.forms.create({});
    await expect(
      caller.forms.update({ id: f.id, content: { not: "an array" } as never }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("forms: delete and duplicate", () => {
  it("deletes a Form", async () => {
    const caller = await newUser();
    const f = await caller.forms.create({});
    await caller.forms.delete({ id: f.id });
    await expect(caller.forms.get({ id: f.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await caller.forms.list()).toEqual([]);
  });

  it("duplicates a Form into a new, independent Form", async () => {
    const caller = await newUser();
    const f = await caller.forms.create({ title: "Survey" });
    await caller.forms.update({ id: f.id, content: [paragraph] });
    const copy = await caller.forms.duplicate({ id: f.id });
    expect(copy.id).not.toBe(f.id);
    expect(copy.title).toBe("Copy of Survey");
    expect(copy.content).toEqual([paragraph]);

    await caller.forms.update({ id: copy.id, title: "Changed", content: [] });
    expect(await caller.forms.get({ id: f.id })).toMatchObject({
      title: "Survey",
      content: [paragraph],
    });
  });
});

describe("forms: access control", () => {
  it("rejects every procedure without a session", async () => {
    const caller = await callerFor();
    const id = "00000000-0000-4000-8000-000000000000";
    for (const call of [
      () => caller.forms.list(),
      () => caller.forms.get({ id }),
      () => caller.forms.create({}),
      () => caller.forms.update({ id, title: "x" }),
      () => caller.forms.delete({ id }),
      () => caller.forms.duplicate({ id }),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
  });

  it("hides user B's Form from user A for get, update, delete and duplicate", async () => {
    const a = await newUser();
    const b = await newUser();
    const bForm = await b.forms.create({ title: "Secret" });

    await expect(a.forms.get({ id: bForm.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(a.forms.update({ id: bForm.id, title: "Hacked" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(a.forms.delete({ id: bForm.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(a.forms.duplicate({ id: bForm.id })).rejects.toMatchObject({ code: "NOT_FOUND" });

    expect(await a.forms.list()).toEqual([]);
    expect(await b.forms.get({ id: bForm.id })).toMatchObject({ title: "Secret" });
    expect(await b.forms.list()).toHaveLength(1);
  });

  it("returns NOT_FOUND for an id that does not exist", async () => {
    const a = await newUser();
    await expect(
      a.forms.get({ id: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
