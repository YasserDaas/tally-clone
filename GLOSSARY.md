# Glossary

- **Form**: what a user builds. It has a title and content (an ordered list of Blocks) and is owned by one user. Stored as one row in `forms`.
- **Block**: one item in a Form's content, i.e. one BlockNote block. Every Block is either a Content block or a Field block.
- **Content block**: a Block that shows text to the respondent and collects nothing: heading, paragraph.
- **Field block**: a Block that collects one answer: short answer, long answer, email, number, multiple choice, checkboxes, dropdown. It has a label, and may have a placeholder, options and a required flag.
- **Option**: one choice inside a multiple choice, checkboxes or dropdown Field block.
- **Editor**: the document-style page where the owner edits a Form (BlockNote, editable).
- **Preview**: the Form rendered as a respondent sees it (BlockNote, read-only), with working inputs and validation. It saves nothing.
- **Answer**: a value entered into a Field block in Preview. It is held in client state, never in the Form.
- **Demo account**: the seeded user whose credentials go to the reviewers.
- **Submission** _(stretch)_: a stored set of Answers sent through a Form's public link.

Avoid: "question" (say Field block), "survey" (say Form), "element"/"widget" (say Block).
