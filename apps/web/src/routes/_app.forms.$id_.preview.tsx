import { Button } from "@tally-clone/ui/components/button";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import { FormEditor } from "@/editor/form-editor";
import { PreviewContext } from "@/editor/preview-context";
import { validateAnswers, type Answer, type Answers, type Errors } from "@/editor/validation";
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
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  const state = useMemo(
    () => ({
      answers,
      errors,
      setAnswer: (blockId: string, answer: Answer) => {
        setAnswers((a) => ({ ...a, [blockId]: answer }));
        setErrors(({ [blockId]: _cleared, ...rest }) => rest);
        setSubmitted(false);
      },
    }),
    [answers, errors],
  );

  const onSubmit = () => {
    const found = validateAnswers(content as never, answers);
    setErrors(found);
    setSubmitted(Object.keys(found).length === 0);
  };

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
          <Button type="button" onClick={onSubmit} data-preview-submit>
            Submit
          </Button>
          {Object.keys(errors).length > 0 && (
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
