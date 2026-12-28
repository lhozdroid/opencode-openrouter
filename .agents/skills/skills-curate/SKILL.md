---
name: skills-curate
description: Curate a downloaded skill. Use after downloading or installing any skill, or when asked to tidy, shorten, fix, rename, or deduplicate an existing skill. Reads the skill fully, renames it to <technology>-<action>, fixes frontmatter, shortens content, deletes useless files and folders, and resolves collisions or contradictions.
---

# Skills Curate

Curate one downloaded skill. Work surgically; keep what is useful, remove the rest.

## Workflow

1. **Read fully.** Read the skill's `SKILL.md` and every supporting file before editing. Do not skip files.

2. **Rename.** Rename the skill directory and frontmatter `name` to exactly two kebab-case words: `<technology>-<action>` (e.g. `skills-find`, `postgres-migrate`). Pick the tool or domain as technology and the verb as action. Update every reference to the old name.

3. **Fix frontmatter.**
   - `name`: matches the new directory ID.
   - `description`: state what the skill does and when to use it. Include the trigger words a user or model would say. One or two sentences.
   - Keep only valid OpenCode V2 fields; drop unsupported or redundant keys.
   - Set `metadata.opencode/autoinvoke: false` only when the skill should be hidden from model auto-discovery.

4. **Rewrite content.**
   - Make it shorter and more direct: imperative voice, numbered steps, no preamble or filler.
   - Improve prompting: concrete actions, explicit inputs/outputs, clear stop conditions.
   - Remove repetition, low-value examples, and obvious explanations.
   - Keep every non-obvious fact, path, command, and edge case.

5. **Delete dead weight.**
   - Remove unused, empty, redundant, generated, or duplicated files and folders.
   - Delete referenced files only after removing their references.
   - Update all relative paths in `SKILL.md` so every remaining reference resolves.

6. **Resolve collisions and contradictions.**
   - Search sibling skills for overlapping IDs, triggers, or instructions.
   - If a skill ID collides: pick a unique `<technology>-<action>` name or remove the overlap.
   - If instructions contradict another skill: keep one source of truth, delete or defer the conflicting text, and state which skill wins.
   - If two skills duplicate each other: narrow this skill's scope or remove the duplicate section.

7. **Verify.**
   - `SKILL.md` exists at `<skills-root>/<skill-id>/SKILL.md`.
   - ID and `name` are two kebab-case words: `<technology>-<action>`.
   - Frontmatter has `name` and `description`.
   - Every path mentioned in `SKILL.md` exists.
   - No leftover references to deleted files or the old name.
   - Skill still does what its description says.

## Rules

- Do not add features the skill was not meant to have.
- Preserve intent; cut only noise.
- Report renamed, changed, and deleted files plus contradiction fixes in one short list.
