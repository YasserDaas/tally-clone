import { expect, test } from "bun:test";

import { supportedSlashItems } from "../src/editor/slash-menu";

test("slash menu keeps only the supported content blocks, in order", () => {
  const defaults = [
    "heading",
    "heading_2",
    "heading_3",
    "toggle_heading",
    "paragraph",
    "bullet_list",
    "table",
    "image",
    "emoji",
  ].map((key) => ({ key, title: key }));
  expect(supportedSlashItems(defaults).map((i) => i.key)).toEqual([
    "paragraph",
    "heading",
    "heading_2",
    "heading_3",
  ]);
});
