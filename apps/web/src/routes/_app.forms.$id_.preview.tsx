import { Button } from "@tally-clone/ui/components/button";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router";

import { FormEditor } from "@/editor/form-editor";
import { PreviewContext, usePreviewState } from "@/editor/preview-context";
import { trpc } from "@/utils/trpc";

export default function FormPreviewRoute() {
  const { id = "" } = useParams();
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
  return <PreviewPage key={form.data.id} form={form.data} />;
}

function PreviewPage({ form }: { form: { id: string; title: string; content: unknown } }) {
  const content = useMemo(() => (Array.isArray(form.content) ? form.content : []), [form.content]);
  const { state, submit, submitted, hasErrors } = usePreviewState(content);

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
        <Button variant="ghost" size="sm" render={<Link to={`/forms/${form.id}`} />}>
          <ArrowLeftIcon /> Back to editor
        </Button>
        <span className="text-sm text-muted-foreground">Preview</span>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <h1 className="mb-4 px-[54px] text-4xl font-bold" data-preview-title>
          {form.title}
        </h1>
        <PreviewContext.Provider value={state}>
          <FormEditor initialContent={content} editable={false} />
        </PreviewContext.Provider>
        <div className="mt-6 px-[54px]">
          <Button type="button" onClick={submit} data-preview-submit>
            Submit
          </Button>
          {hasErrors && (
            <p role="alert" className="mt-2 text-sm text-red-500">
              Please fix the highlighted fields.
            </p>
          )}
          {submitted && (
            <p role="status" data-preview-notice className="mt-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
              Preview — responses aren't saved
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
