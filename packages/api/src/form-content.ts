import { z } from "zod";

/**
 * Zod schema for `forms.content`: the BlockNote block array (ADR-0002).
 *
 * To add or change a Field block (ticket 06): edit `fieldBlockSchemas` below. Each entry is one
 * strict block schema built with `fieldBlock(type, props)`; nothing else needs to change.
 */

// BlockNote inline content, kept loose: the editor owns its shape.
const inlineContentSchema = z.array(z.looseObject({ type: z.string() }));

// Props of a custom Field block. BlockNote props are primitives, so options are a JSON string
// (an array of at least one string). Keep in step with apps/web/src/editor/field-blocks.tsx.
const optionsProp = z.string().refine((value) => {
  try {
    return z.array(z.string()).min(1).safeParse(JSON.parse(value)).success;
  } catch {
    return false;
  }
}, "options must be a JSON array with at least one string");

const textFieldProps = { placeholder: z.string(), required: z.boolean() };
const choiceFieldProps = { options: optionsProp, required: z.boolean() };

/** A Field block: strict props, label as inline content, never any children. */
function fieldBlock<Type extends string, Props extends z.ZodRawShape>(type: Type, props: Props) {
  return z.strictObject({
    id: z.string().min(1),
    type: z.literal(type),
    props: z.strictObject(props),
    content: inlineContentSchema.optional(),
    children: z.array(z.never()).default([]),
  });
}

export const fieldBlockSchemas = [
  fieldBlock("shortAnswer", textFieldProps),
  fieldBlock("longAnswer", textFieldProps),
  fieldBlock("email", textFieldProps),
  fieldBlock("number", textFieldProps),
  fieldBlock("multipleChoice", choiceFieldProps),
  fieldBlock("checkboxes", choiceFieldProps),
  fieldBlock("dropdown", { ...choiceFieldProps, placeholder: z.string() }),
] as const;

/** BlockNote built-in block types allowed through as-is (Content blocks and friends). */
const builtInBlockTypes = [
  "paragraph",
  "heading",
  "bulletListItem",
  "numberedListItem",
  "checkListItem",
  "quote",
  "divider",
] as const;

export type FormBlock = {
  id: string;
  type: string;
  props: Record<string, unknown>;
  content?: unknown;
  children: FormBlock[];
};

const builtInBlockSchemas = builtInBlockTypes.map((type) =>
  z.looseObject({
    id: z.string().min(1),
    type: z.literal(type),
    props: z.record(z.string(), z.unknown()).default({}),
    content: z.unknown().optional(),
    children: z.array(z.lazy((): z.ZodType<FormBlock> => blockSchema)).default([]),
  }),
);

const blockSchema: z.ZodType<FormBlock> = z.discriminatedUnion("type", [
  ...fieldBlockSchemas,
  ...builtInBlockSchemas,
]) as unknown as z.ZodType<FormBlock>;

export const formContentSchema = z.array(blockSchema).max(1000);

export type FormContent = z.infer<typeof formContentSchema>;
