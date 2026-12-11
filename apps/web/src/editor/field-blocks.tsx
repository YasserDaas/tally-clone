import { insertOrUpdateBlockForSlashMenu, type PropSchema } from "@blocknote/core";
import { createReactBlockSpec } from "@blocknote/react";
import { useEffect, useRef, type ReactNode } from "react";

import { describeField, fieldTypes, isChoiceType, type FieldType } from "./field-types";
import { usePreview } from "./preview-context";
import type { FormEditorInstance } from "./schema";
import {
  addOptionAfter,
  encodeOptions,
  parseOptions,
  removeOption,
  setOption,
} from "./options";

/**
 * Field blocks (GLOSSARY). Keep props in step with packages/api/src/form-content.ts; the Field
 * type list itself is field-types.ts.
 *
 * Each block: label = inline content (`contentRef`), `required` toggle in a hover toolbar,
 * a greyed stand-in control. Text-like Fields type their placeholder into the stand-in input;
 * choice Fields edit `options` (JSON-string prop) as rows.
 *
 * Render split (ADR-0003): `render` -> `FieldShell` (label + required) -> `FieldControl`, which
 * renders `EditControl` in the Editor and `PreviewControl` (real inputs) when read-only.
 */

const textProps = {
  placeholder: { default: "" },
  required: { default: false },
} as const;
const choiceProps = {
  options: { default: JSON.stringify(["Option 1"]) },
  required: { default: false },
} as const;
const dropdownProps = { ...choiceProps, placeholder: { default: "" } } as const;

/** The block as the render functions see it (BlockNote's generic types do not narrow per Field). */
type FieldBlock = {
  id: string;
  type: FieldType;
  props: { placeholder: string; options: string; required: boolean };
};
type FieldEditor = {
  isEditable: boolean;
  updateBlock: (block: FieldBlock, update: { props: Record<string, unknown> }) => unknown;
};
type RenderProps = {
  block: FieldBlock;
  editor: FieldEditor;
  contentRef: (node: HTMLElement | null) => void;
};

// Inputs live inside ProseMirror's DOM: keep them out of its selection / key handling.
const isolated = {
  contentEditable: false,
  suppressContentEditableWarning: true,
} as const;

function setProps(editor: FieldEditor, block: FieldBlock, props: Record<string, unknown>) {
  editor.updateBlock(block, { props });
}

/**
 * ProseMirror listens natively on its root and handles keys (arrows, type-ahead), paste and
 * mousedown even when read-only, which breaks <select> and friends. React's stopPropagation is too
 * late (React listens higher up), so stop these events natively, on the way up from the control.
 * Default actions are untouched, so the inputs behave normally.
 */
const SHIELDED_EVENTS = [
  "keydown",
  "keyup",
  "keypress",
  "beforeinput",
  "paste",
  "cut",
  "copy",
  "mousedown",
  "dragstart",
  "compositionstart",
  "compositionend",
] as const;

function useShieldFromProseMirror(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const stop = (e: Event) => e.stopPropagation();
    for (const type of SHIELDED_EVENTS) el.addEventListener(type, stop);
    return () => {
      for (const type of SHIELDED_EVENTS) el.removeEventListener(type, stop);
    };
  }, [ref, enabled]);
}

function FieldShell({ block, editor, contentRef }: RenderProps) {
  const required = block.props.required;
  const editable = editor.isEditable;
  const controlRef = useRef<HTMLDivElement>(null);
  useShieldFromProseMirror(controlRef, !editable);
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
      <div {...isolated} ref={controlRef}>
        <FieldControl block={block} editor={editor} />
      </div>
    </div>
  );
}

function FieldControl({ block, editor }: Pick<RenderProps, "block" | "editor">) {
  if (!editor.isEditable) return <PreviewControl block={block} />;
  return <EditControl block={block} editor={editor} />;
}

const realInput =
  "w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

// Real inputs inside the read-only editor. Answers go to the PreviewContext, never the document.
function PreviewControl({ block }: Pick<RenderProps, "block">) {
  const { answers, errors, setAnswer } = usePreview();
  const { id, type } = block;
  const descriptor = describeField(type);
  const answer = answers[id];
  const text = typeof answer === "string" ? answer : "";
  const picked = Array.isArray(answer) ? answer : [];
  const error = errors[id];
  const options = isChoiceType(type) ? parseOptions(block.props.options).filter(Boolean) : [];
  const common = {
    id: `field-${id}`,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `error-${id}` : undefined,
    "data-field-input": type,
  };

  const onText = (e: { target: { value: string } }) => setAnswer(id, e.target.value);
  const choiceLabels = (render: (option: string) => ReactNode) =>
    options.map((o) => (
      <label key={o} className="flex items-center gap-2 text-sm">
        {render(o)}
        {o}
      </label>
    ));

  let control: ReactNode;
  if (descriptor.kind === "textarea") {
    control = (
      <textarea {...common} rows={4} className={realInput} placeholder={block.props.placeholder}
        value={text} onChange={onText} />
    );
  } else if (descriptor.kind === "text") {
    control = (
      <input {...common} type="text" className={realInput} placeholder={block.props.placeholder}
        inputMode={descriptor.format === "number" ? "decimal" : descriptor.format === "email" ? "email" : undefined}
        autoComplete="off" value={text} onChange={onText} />
    );
  } else if (descriptor.choice === "select") {
    control = (
      <select {...common} className={realInput} value={text} onChange={onText}>
        <option value="">{block.props.placeholder || "Select an option…"}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
  } else if (descriptor.choice === "radio") {
    control = (
      <div role="radiogroup" id={common.id} data-field-input={type} className="space-y-1.5">
        {choiceLabels((o) => (
          <input type="radio" name={`field-${id}`} checked={text === o} onChange={() => setAnswer(id, o)} />
        ))}
      </div>
    );
  } else {
    control = (
      <div role="group" id={common.id} data-field-input={type} className="space-y-1.5">
        {choiceLabels((o) => (
          <input
            type="checkbox"
            checked={picked.includes(o)}
            onChange={(e) => setAnswer(id, e.target.checked ? [...picked, o] : picked.filter((x) => x !== o))}
          />
        ))}
      </div>
    );
  }
  return (
    <>
      {control}
      {error && (
        <p id={`error-${id}`} role="alert" data-field-error className="mt-1 text-sm text-red-500">
          {error}
        </p>
      )}
    </>
  );
}

const standIn =
  "w-full rounded-md border border-input bg-muted/40 px-3 py-1.5 text-sm text-muted-foreground placeholder:text-muted-foreground/60";

const MARKERS = { radio: "radio", checkbox: "checkbox", select: "number" } as const;

function EditControl({ block, editor }: Pick<RenderProps, "block" | "editor">) {
  const descriptor = describeField(block.type);
  const onPlaceholder = (e: { target: { value: string } }) =>
    setProps(editor, block, { placeholder: e.target.value });
  const options = descriptor.choice && (
    <OptionRows block={block} editor={editor} marker={MARKERS[descriptor.choice]} />
  );

  if (descriptor.kind === "textarea") {
    return (
      <textarea
        rows={3}
        className={`${standIn} resize-none`}
        placeholder="Placeholder"
        value={block.props.placeholder}
        onChange={onPlaceholder}
      />
    );
  }
  if (descriptor.kind === "text") {
    return (
      <input
        className={standIn}
        placeholder="Placeholder"
        value={block.props.placeholder}
        onChange={onPlaceholder}
      />
    );
  }
  if (descriptor.choice === "select") {
    return (
      <div className="space-y-2">
        <input
          className={standIn}
          placeholder="Select an option…"
          aria-label="Placeholder"
          value={block.props.placeholder}
          onChange={onPlaceholder}
        />
        {options}
      </div>
    );
  }
  return options;
}

function OptionRows({
  block,
  editor,
  marker,
}: Pick<RenderProps, "block" | "editor"> & { marker: "radio" | "checkbox" | "number" }) {
  const options = parseOptions(block.props.options);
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

function makeField<const Type extends FieldType, const Props extends PropSchema>(
  type: Type,
  propSchema: Props,
) {
  return createReactBlockSpec(
    { type, propSchema, content: "inline" },
    // BlockNote's render props are generic per block; the Field blocks only need FieldBlock's shape.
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
  dropdown: makeField("dropdown", dropdownProps)(),
};

/** Slash-menu items for the "Inputs" group. */
export function inputSlashItems(editor: FormEditorInstance) {
  return fieldTypes.map((key) => {
    const { label, subtext, aliases } = describeField(key);
    return {
      key,
      title: label,
      subtext,
      aliases: [...aliases],
      group: "Inputs",
      onItemClick: () => {
        insertOrUpdateBlockForSlashMenu(editor, { type: key });
      },
    };
  });
}
