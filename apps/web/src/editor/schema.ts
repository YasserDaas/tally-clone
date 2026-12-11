import { BlockNoteSchema, createHeadingBlockSpec, defaultBlockSpecs } from "@blocknote/core";

/**
 * The single BlockNote schema for a Form. Editor (editable) and Preview (read-only, ticket 07)
 * both import it, so a document always renders the same way.
 *
 * Ticket 06: add the Field blocks to `blockSpecs` below (and mirror them in
 * packages/api/src/form-content.ts `fieldBlockSchemas`).
 */
export const formSchema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph: defaultBlockSpecs.paragraph,
    heading: createHeadingBlockSpec({ levels: [1, 2, 3], allowToggleHeadings: false }),
  },
});

export type FormSchema = typeof formSchema;
export type FormEditorInstance = typeof formSchema.BlockNoteEditor;
export type FormBlockNoteBlock = typeof formSchema.Block;
