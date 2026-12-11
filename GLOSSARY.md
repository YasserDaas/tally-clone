# Glossary

- **Form**: what a user builds. It has a title and content (an ordered list of Blocks) and is owned by one user. Stored as one row in `forms`.
- **Block**: one item in a Form's content, i.e. one BlockNote block. Every Block is either a Content block or a Field block.
- **Content block**: a Block that shows text to the respondent and collects nothing: heading, paragraph.
- **Field block**: a Block that collects one answer: short answer, long answer, email, number, multiple choice, checkboxes, dropdown. It has a label, and may have a placeholder, options and a required flag.
- **Option**: one choice inside a multiple choice, checkboxes or dropdown Field block.
- **Editor**: the document-style page where the owner edits a Form (BlockNote, editable).
- **Preview**: the Form rendered as a respondent sees it (BlockNote, read-only), with working inputs and validation. It saves nothing.
- **Answer**: a value entered into a Field block, keyed by block id. In Preview it is held in client state only. On the Public link it is stored in a Submission. It is never written into the Form.
- **Demo account**: the seeded user whose credentials go to the reviewers.
- **Published form**: a Form whose snapshot (`published_title`, `published_content`) is live on its Public link. Later edits stay drafts ("Unpublished changes") until the owner publishes again. See ADR-0004.
- **Public link**: `/f/:id`, where `id` is the first 8 hex characters of the Form's uuid. Anyone can fill in a Published form there without logging in.
- **Submission**: a stored set of Answers sent through a Form's Public link. The owner sees them in the Submissions table, one column per Field block of the current snapshot.

Avoid: "question" (say Field block), "survey" (say Form), "element"/"widget" (say Block).
