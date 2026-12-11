import type { FormContent } from "../form-content";

/** Sample Forms for the Demo account. Titles are the idempotency key: keep them unique. */

const text = (value: string) => [{ type: "text", text: value, styles: {} }];

const content = (id: string, type: string, value: string, props: Record<string, unknown> = {}) => ({
  id,
  type,
  props,
  content: text(value),
  children: [],
});

const field = (
  id: string,
  type: string,
  label: string,
  props: Record<string, unknown> = {},
) => content(id, type, label, { placeholder: "", required: false, ...props });

const choice = (
  id: string,
  type: string,
  label: string,
  options: string[],
  props: Record<string, unknown> = {},
) => content(id, type, label, { options: JSON.stringify(options), required: false, ...props });

const divider = (id: string) => ({ id, type: "divider", props: {}, children: [] });

export type SampleForm = { title: string; content: FormContent };

export const sampleForms: SampleForm[] = [
  {
    title: "Customer feedback",
    content: [
      content("cf-title", "heading", "How are we doing?", { level: 1 }),
      content("cf-intro", "paragraph", "Tell us about your experience. It takes a minute."),
      field("cf-name", "shortAnswer", "Your name", { placeholder: "Jane Doe", required: true }),
      field("cf-email", "email", "Email", { placeholder: "jane@example.com", required: true }),
      choice("cf-rating", "multipleChoice", "How would you rate us?", [
        "Excellent",
        "Good",
        "Okay",
        "Poor",
      ], { required: true }),
      field("cf-comments", "longAnswer", "What could we do better?", {
        placeholder: "Anything on your mind",
      }),
    ],
  },
  {
    title: "Event RSVP",
    content: [
      content("ev-title", "heading", "Summer meetup", { level: 1 }),
      content("ev-intro", "paragraph", "Join us on the roof. Please RSVP below."),
      divider("ev-divider"),
      field("ev-name", "shortAnswer", "Full name", { required: true }),
      field("ev-email", "email", "Email", { required: true }),
      field("ev-guests", "number", "Number of guests", { placeholder: "1", required: true }),
      choice("ev-diet", "checkboxes", "Dietary requirements", [
        "Vegetarian",
        "Vegan",
        "Gluten free",
        "None",
      ]),
      choice("ev-arrival", "dropdown", "Arrival time", ["6 pm", "7 pm", "8 pm"], {
        placeholder: "Pick a time",
      }),
    ],
  },
];
