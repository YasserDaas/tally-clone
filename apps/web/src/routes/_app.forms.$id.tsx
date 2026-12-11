import { Button } from "@tally-clone/ui/components/button";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, EyeIcon } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { FormEditor } from "@/editor/form-editor";
import { SaveIndicator } from "@/editor/save-indicator";
import { useAutosave } from "@/editor/use-autosave";
import { trpc } from "@/utils/trpc";

export default function FormEditorRoute() {
  const { id = "" } = useParams();
  // Content is read once into the editor; never refetch it over the user's edits.
  const form = useQuery({
    ...trpc.forms.get.queryOptions({ id }),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (form.isPending) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="mt-6 h-40 w-full" />
      </div>
    );
  }
  if (form.isError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-semibold">Form not found</h1>
        <Button variant="link" className="px-0" render={<Link to="/" />}>
          Back to your forms
        </Button>
      </div>
    );
  }
  return <EditorPage key={form.data.id} form={form.data} />;
}

function EditorPage({ form }: { form: { id: string; title: string; content: unknown } }) {
  const autosave = useAutosave(form.id);
  const [title, setTitle] = useState(form.title);
  const [lastGoodTitle, setLastGoodTitle] = useState(form.title);

  const onTitleChange = (value: string) => {
    setTitle(value);
    const trimmed = value.trim();
    if (trimmed) {
      setLastGoodTitle(trimmed);
      autosave.update({ title: trimmed });
    }
  };

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
        <Button variant="ghost" size="sm" render={<Link to="/" />}>
          <ArrowLeftIcon /> Dashboard
        </Button>
        <div className="flex items-center gap-3">
          <SaveIndicator status={autosave.status} error={autosave.error} onRetry={autosave.retry} />
          <Button variant="outline" size="sm" render={<Link to={`/forms/${form.id}/preview`} />}>
            <EyeIcon /> Preview
          </Button>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <input
          aria-label="Form title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={() => setTitle(lastGoodTitle)}
          maxLength={200}
          placeholder="Untitled form"
          className="mb-4 w-full bg-transparent px-[54px] text-4xl font-bold outline-none placeholder:text-muted-foreground"
        />
        <FormEditor
          initialContent={Array.isArray(form.content) ? form.content : []}
          onChange={(content) => autosave.update({ content })}
        />
      </div>
    </div>
  );
}
