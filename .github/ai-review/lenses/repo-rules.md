# Lens: repository rules

Find places where this PR breaks a rule this repository has written down. Use
`"lens": "repo-rules"`.

Read the rules first:

- `.claude/CLAUDE.md`, and the `CLAUDE.md` of each component the PR touches.
- Every file in `.github/instructions/` whose `applyTo` globs match a changed
  path.
- The `DESIGN.md` of each component the PR touches, and the sub-designs it
  links for the changed paths. Pay attention to invariants and review notes.

Then check the PR against them. Typical cases:

- A source change without the generated files that go with it.
- A hand edit to a generated file.
- An invariant from a design document that the change breaks.
- A design document sentence that this PR makes false.
- A customer name in code, comments, or the PR description.
- A focused test (`FIt`, `FDescribe`) left in.

Report a finding only when you can quote the rule. Put the quote and the file
it comes from in the body.

Do not report:

- Preferences that are not written in those files.
- Formatting that the repository's tools fix automatically.
- Missing labels or release notes; other checks cover those.
