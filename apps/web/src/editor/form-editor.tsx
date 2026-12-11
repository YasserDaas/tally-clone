import { filterSuggestionItems, type PartialBlock } from "@blocknote/core";
import {
  type DefaultReactSuggestionItem,
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { useTheme } from "next-themes";

import { formSchema, type FormEditorInstance } from "./schema";
import { inputSlashItems } from "./field-blocks";
import { supportedSlashItems } from "./slash-menu";

/** Slash-menu items for the Editor (Content blocks, then Inputs). */
function slashMenuItems(editor: FormEditorInstance, query: string) {
  // The runtime items carry BlockNote's `key` (e.g. "heading_2"); the React type omits it.
  const defaults = getDefaultReactSlashMenuItems(editor) as (DefaultReactSuggestionItem & {
    key: string;
  })[];
  const items = [...supportedSlashItems(defaults), ...inputSlashItems(editor)];
  return filterSuggestionItems(items, query);
}

type Props = {
  /** Stored `forms.content`; read once when the editor mounts. */
  initialContent: unknown[];
  /** false mounts the same document read-only (Preview, ticket 07). */
  editable?: boolean;
  onChange?: (content: unknown[]) => void;
};

export function FormEditor({ initialContent, editable = true, onChange }: Props) {
  const { resolvedTheme } = useTheme();
  const editor = useCreateBlockNote({
    schema: formSchema,
    initialContent: initialContent.length ? (initialContent as PartialBlock[]) : undefined,
    placeholders: { default: "Type '/' for blocks" },
  });

  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      theme={resolvedTheme === "light" ? "light" : "dark"}
      slashMenu={false}
      onChange={() => onChange?.(editor.document)}
    >
      <SuggestionMenuController
        triggerCharacter="/"
        getItems={async (query) => slashMenuItems(editor, query)}
      />
    </BlockNoteView>
  );
}
