import { BlockNoteSchema, createHeadingBlockSpec, defaultBlockSpecs } from "@blocknote/core";

import { fieldBlockSpecs } from "./field-blocks";

/**
 * The single BlockNote schema for a Form. Editor (editable) and Preview (read-only, ticket 07)
 * both import it, so a document always renders the same way.
 *
 * Field blocks are in field-blocks.tsx; mirror them in packages/api/src/form-content.ts.
 */
export const formSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph: defaultBlockSpecs.paragraph,
    heading: createHeadingBlockSpec({ levels: [1, 2, 3], allowToggleHeadings: false }),
    ...fieldBlockSpecs,
  },
});

export type FormSchema = typeof formSchema;
export type FormEditorInstance = typeof formSchema.BlockNoteEditor;
export type FormBlockNoteBlock = typeof formSchema.Block;
