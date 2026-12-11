import { insertOrUpdateBlockForSlashMenu } from "@blocknote/core";
import { createReactBlockSpec } from "@blocknote/react";
import { useEffect, useRef, type ReactNode } from "react";

import {
  addOptionAfter,
  encodeOptions,
  parseOptions,
  removeOption,
  setOption,
} from "./options";

/**
 * Field blocks (GLOSSARY). Keep props in step with packages/api/src/form-content.ts.
 *
 * Each block: label = inline content (`contentRef`), `required` toggle in a hover toolbar,
 * a greyed stand-in control. Text-like Fields type their placeholder into the stand-in input;
 * choice Fields edit `options` (JSON-string prop) as rows.
 *
 * Render split (ADR-0003): `render` -> `FieldShell` (label + required) -> `FieldControl`. Ticket 07
 * branches in `FieldControl` on `editor.isEditable` and renders real inputs instead of `EditControl`.
 */

export const fieldTypes = [
  "shortAnswer",
  "longAnswer",
  "email",
  "number",
  "multipleChoice",
  "checkboxes",
  "dropdown",
] as const;
export type FieldType = (typeof fieldTypes)[number];

const textProps = {
  placeholder: { default: "" },
  required: { default: false },
} as const;
const choiceProps = {
  options: { default: JSON.stringify(["Option 1"]) },
  required: { default: false },
} as const;

type AnyEditor = { isEditable: boolean; updateBlock: (b: any, u: any) => unknown };
type FieldBlock = { type: string; props: { placeholder?: string; options?: string; required: boolean } };
type RenderProps = {
  block: any;
  editor: any;
  contentRef: (node: HTMLElement | null) => void;
};

// Inputs live inside ProseMirror's DOM: keep them out of its selection / key handling.
const isolated = {
  contentEditable: false,
  suppressContentEditableWarning: true,
} as const;

function setProps(editor: AnyEditor, block: FieldBlock, props: Record<string, unknown>) {
  editor.updateBlock(block, { props });
}

function FieldShell({ block, editor, contentRef }: RenderProps) {
  const required = block.props.required as boolean;
  const editable = editor.isEditable as boolean;
  return (
    <div className="group relative my-2 w-full rounded-md px-1 py-2" data-field-type={block.type}>
      {editable && (
        <div
          {...isolated}
          className="absolute -top-3 right-1 z-10 flex items-center gap-2 rounded-md border bg-background px-2 py-0.5 text-xs text-muted-foreground opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          <span>Required</span>
          <button
            type="button"
            role="switch"
            aria-checked={required}
            aria-label="Required"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setProps(editor, block, { required: !required })}
            className={`relative h-4 w-7 rounded-full transition-colors ${required ? "bg-primary" : "bg-muted-foreground/40"}`}
          >
            <span
              className={`absolute top-0.5 size-3 rounded-full bg-background transition-all ${required ? "left-3.5" : "left-0.5"}`}
            />
          </button>
        </div>
      )}
      <div className="mb-1.5 flex items-baseline gap-0.5 font-medium">
        <span ref={contentRef} className="min-w-4" data-field-label />
        {required && (
          <span {...isolated} aria-hidden className="text-red-500">
            *
          </span>
        )}
      </div>
      <div {...isolated}>
        <FieldControl block={block} editor={editor} />
      </div>
    </div>
  );
}

function FieldControl({ block, editor }: Pick<RenderProps, "block" | "editor">) {
  // Ticket 07: `if (!editor.isEditable) return <PreviewControl .../>` goes here.
  return <EditControl block={block} editor={editor} />;
}

const standIn =
  "w-full rounded-md border border-input bg-muted/40 px-3 py-1.5 text-sm text-muted-foreground placeholder:text-muted-foreground/60";

function EditControl({ block, editor }: Pick<RenderProps, "block" | "editor">) {
  const type = block.type as FieldType;
  const editable = editor.isEditable as boolean;
  switch (type) {
    case "longAnswer":
      return (
        <textarea
          rows={3}
          className={`${standIn} resize-none`}
          placeholder="Placeholder"
          value={block.props.placeholder}
          readOnly={!editable}
          onChange={(e) => setProps(editor, block, { placeholder: e.target.value })}
        />
      );
    case "shortAnswer":
    case "email":
    case "number":
      return (
        <input
          className={standIn}
          placeholder="Placeholder"
          value={block.props.placeholder}
          readOnly={!editable}
          onChange={(e) => setProps(editor, block, { placeholder: e.target.value })}
        />
      );
    case "dropdown":
      return (
        <div className="space-y-2">
          <input
            className={standIn}
            placeholder="Select an option…"
            aria-label="Placeholder"
            value={block.props.placeholder}
            readOnly={!editable}
            onChange={(e) => setProps(editor, block, { placeholder: e.target.value })}
          />
          <OptionRows block={block} editor={editor} marker="number" />
        </div>
      );
    case "multipleChoice":
      return <OptionRows block={block} editor={editor} marker="radio" />;
    case "checkboxes":
      return <OptionRows block={block} editor={editor} marker="checkbox" />;
  }
}

function OptionRows({
  block,
  editor,
  marker,
}: Pick<RenderProps, "block" | "editor"> & { marker: "radio" | "checkbox" | "number" }) {
  const options = parseOptions(block.props.options);
  const editable = editor.isEditable as boolean;
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const focusIndex = useRef<number | null>(null);

  // Focus the row a keystroke asked for, once React has rendered it.
  useEffect(() => {
    if (focusIndex.current !== null) {
      inputs.current[focusIndex.current]?.focus();
      focusIndex.current = null;
    }
  });

  const commit = (next: string[]) => setProps(editor, block, { options: encodeOptions(next) });

  return (
    <ul className="space-y-1.5">
      {options.map((option, i) => (
        <li key={i} className="flex items-center gap-2">
          <MarkerGlyph kind={marker} index={i} />
          <input
            ref={(el) => {
              inputs.current[i] = el;
            }}
            className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-muted-foreground hover:border-input focus:border-input focus:outline-none"
            placeholder={`Option ${i + 1}`}
            aria-label={`Option ${i + 1}`}
            value={option}
            readOnly={!editable}
            onChange={(e) => commit(setOption(options, i, e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                focusIndex.current = i + 1;
                commit(addOptionAfter(options, i));
              } else if (e.key === "Backspace" && option === "" && options.length > 1) {
                e.preventDefault();
                focusIndex.current = Math.max(0, i - 1);
                commit(removeOption(options, i));
              }
            }}
          />
        </li>
      ))}
    </ul>
  );
}

function MarkerGlyph({ kind, index }: { kind: "radio" | "checkbox" | "number"; index: number }): ReactNode {
  if (kind === "number") {
    return <span className="w-4 text-center text-xs text-muted-foreground">{index + 1}.</span>;
  }
  return (
    <span
      aria-hidden
      className={`size-4 shrink-0 border border-muted-foreground/60 ${kind === "radio" ? "rounded-full" : "rounded-[4px]"}`}
    />
  );
}

function makeField<const Type extends FieldType>(
  type: Type,
  propSchema: typeof textProps | typeof choiceProps | (typeof choiceProps & { placeholder: { default: string } }),
) {
  return createReactBlockSpec(
    { type, propSchema: propSchema as any, content: "inline" },
    { render: (props) => <FieldShell {...(props as unknown as RenderProps)} /> },
  );
}

export const fieldBlockSpecs = {
  shortAnswer: makeField("shortAnswer", textProps)(),
  longAnswer: makeField("longAnswer", textProps)(),
  email: makeField("email", textProps)(),
  number: makeField("number", textProps)(),
  multipleChoice: makeField("multipleChoice", choiceProps)(),
  checkboxes: makeField("checkboxes", choiceProps)(),
  dropdown: makeField("dropdown", { ...choiceProps, placeholder: { default: "" } })(),
};

type InputItem = {
  key: FieldType;
  title: string;
  subtext: string;
  aliases: string[];
  props?: Record<string, unknown>;
};

export const inputItems: InputItem[] = [
  { key: "shortAnswer", title: "Short answer", subtext: "A single line of text", aliases: ["text", "input"] },
  { key: "longAnswer", title: "Long answer", subtext: "A multi-line text box", aliases: ["textarea", "paragraph"] },
  { key: "email", title: "Email", subtext: "An email address", aliases: ["mail"] },
  { key: "number", title: "Number", subtext: "A numeric value", aliases: ["numeric"] },
  { key: "multipleChoice", title: "Multiple choice", subtext: "Pick one option", aliases: ["radio", "single"] },
  { key: "checkboxes", title: "Checkboxes", subtext: "Pick any number of options", aliases: ["multi", "checkbox"] },
  { key: "dropdown", title: "Dropdown", subtext: "Pick one from a list", aliases: ["select"] },
];

/** Slash-menu items for the "Inputs" group. */
export function inputSlashItems(editor: unknown) {
  return inputItems.map(({ key, title, subtext, aliases, props }) => ({
    key,
    title,
    subtext,
    aliases,
    group: "Inputs",
    onItemClick: () => {
      insertOrUpdateBlockForSlashMenu(editor as never, { type: key, props } as never);
    },
  }));
}
