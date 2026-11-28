// Parsing of chapter Markdown files (src/content/chapters/<part>/<id>.md).
// Plain JavaScript with no Vite or browser features, so the same code runs in
// the site (pages/ChapterPage.jsx) and in the build check
// (scripts/check-chapters.mjs).

export const CHAPTER_DIR = "src/content/chapters";
export const STATUSES = ["draft", "ready"];
export const PLACEHOLDER = "To be written.";

// Repo-relative path of a chapter's file.
export const chapterPath = (part, id) => `${CHAPTER_DIR}/${part}/${id}.md`;

const unquote = (value) => {
  const v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0]) return v.slice(1, -1);
  return v;
};

// Drop a trailing " # comment" (not inside quotes).
const stripComment = (value) => {
  let quote = null;
  for (let i = 0; i < value.length; i += 1) {
    const c = value[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === "#" && (i === 0 || /\s/.test(value[i - 1]))) {
      return value.slice(0, i).trimEnd();
    }
  }
  return value.trimEnd();
};

// Parse the front matter block:
//
//   ---
//   status: draft
//   contributors:
//     - name: Jane Doe
//       role: Researcher, Example University
//   ---
//
// The reader is forgiving, because people edit it by hand in the browser:
//   - indentation doesn't matter (any spaces, tabs, or none);
//   - an empty slot ("- name:" / "role:" with nothing after them) is skipped;
//   - "contributors: Jane Doe (Example University)" on one line is one person,
//     with the text in brackets as the role; "contributors: []" is none;
//   - a new "name:" without a "-" starts the next person;
//   - status is read case-insensitively ("Ready" works).
// Returns { data, body, errors, warnings }; errors and warnings are
// plain-language messages. Never throws. Errors are kept to what can't be
// guessed: a missing or unclosed block, a status other than draft or ready.
export function parseChapterFile(text) {
  const errors = [];
  const warnings = [];
  const data = { status: "draft", contributors: [] };
  const lines = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");

  if (lines[0].trim() !== "---") {
    errors.push(
      'The file must start with a front matter block: a line "---", the fields, then another "---".',
    );
    return { data, body: lines.join("\n"), errors, warnings };
  }
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === "---");
  if (end === -1) {
    errors.push('The front matter block is not closed. Add a line with just "---" after the last field.');
    return { data, body: "", errors, warnings };
  }

  const people = [];
  let inContributors = false;
  let person = null;
  const seen = new Set();
  const field = (line) => line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);

  for (let i = 1; i < end; i += 1) {
    const lineNo = i + 1;
    let line = stripComment(lines[i]).trim();
    if (!line) continue;

    if (inContributors) {
      if (line.startsWith("-")) {
        person = { name: "", role: "" };
        people.push(person);
        line = line.slice(1).trim();
        if (!line) continue;
      }
      const m = field(line);
      const key = m?.[1].toLowerCase();
      if (key === "name" || key === "role") {
        if (!person || (key === "name" && person.name)) {
          person = { name: "", role: "" };
          people.push(person);
        }
        person[key] = unquote(m[2]);
        continue;
      }
      if (!m) {
        warnings.push(`Line ${lineNo} ("${line}") is ignored. Write contributors as "- name: ..." and "role: ..." lines.`);
        continue;
      }
      inContributors = false; // another top-level field
    }

    const m = field(line);
    if (!m) {
      errors.push(`Line ${lineNo} ("${line}") is not a "field: value" line.`);
      continue;
    }
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (seen.has(key)) errors.push(`Line ${lineNo}: the field "${key}" appears twice. Keep one.`);
    seen.add(key);

    if (key === "status") {
      const status = unquote(value).trim().toLowerCase();
      if (STATUSES.includes(status)) data.status = status;
      else errors.push(`Line ${lineNo}: status is "${unquote(value)}". It must be "draft" or "ready".`);
    } else if (key === "contributors") {
      const single = unquote(value);
      if (single === "") {
        inContributors = true;
        person = null;
      } else if (!/^\[\s*\]$/.test(single)) {
        const bracket = single.match(/^(.*?)\s*\((.*)\)\s*$/);
        people.push(bracket ? { name: bracket[1], role: bracket[2] } : { name: single, role: "" });
      }
    } else {
      warnings.push(`Line ${lineNo}: unknown field "${m[1]}" is ignored. Use "status" and "contributors".`);
    }
  }

  people.forEach(({ name, role }) => {
    if (!name && role) warnings.push(`A contributor has a role ("${role}") but no name, so it is not shown. Add the name after "name:".`);
  });
  data.contributors = people
    .filter(({ name }) => name)
    .map(({ name, role }) => (role ? { name, role } : { name }));

  return { data, body: lines.slice(end + 1).join("\n"), errors, warnings };
}

// Split a chapter body at its "## " headings (outside code blocks). Returns
// { preamble, sections: [{ title, body }] }; preamble is any text before the
// first heading.
export function splitSections(body) {
  const sections = [];
  const preamble = [];
  let current = null;
  let fence = null;

  for (const line of body.split("\n")) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
    }
    const heading = !fence && line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (heading) {
      current = { title: heading[1], lines: [] };
      sections.push(current);
    } else {
      (current ? current.lines : preamble).push(line);
    }
  }

  return {
    preamble: preamble.join("\n").trim(),
    sections: sections.map(({ title, lines }) => ({ title, body: lines.join("\n").trim() })),
  };
}

// True for a section that has not been written yet.
export const isPlaceholder = (body) => body === "" || body === PLACEHOLDER;

// Compare a file's headings with its part's outline. Returns plain-language
// warnings: headings not in the outline, outline headings missing from the
// file, and outline headings out of order.
export function checkOutline(titles, outline) {
  const warnings = [];
  titles
    .filter((title) => !outline.includes(title))
    .forEach((title) =>
      warnings.push(
        `Heading "## ${title}" is not in this part's outline. Rename it to one of: ${outline
          .map((t) => `"${t}"`)
          .join(", ")}; or ask in your issue if a new section is needed.`,
      ),
    );
  outline
    .filter((title) => !titles.includes(title))
    .forEach((title) => warnings.push(`Heading "## ${title}" is missing. Add it back, with "${PLACEHOLDER}" if it is empty.`));
  const duplicates = titles.filter((title, i) => titles.indexOf(title) !== i);
  [...new Set(duplicates)].forEach((title) =>
    warnings.push(`Heading "## ${title}" appears more than once. Merge the sections into one.`),
  );

  const known = [...new Set(titles.filter((title) => outline.includes(title)))];
  const expected = outline.filter((title) => known.includes(title));
  if (known.join("\n") !== expected.join("\n")) {
    warnings.push(
      `The sections are out of order. Put them in this order: ${expected.map((t) => `"${t}"`).join(", ")}.`,
    );
  }
  return warnings;
}
