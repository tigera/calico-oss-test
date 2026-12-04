# Lens: correctness

Find bugs this PR introduces. Use `"lens": "correctness"`.

The diff alone is not enough. For each changed function, open the file and
read the whole function. Then follow the change outward:

- Who calls the changed code? Do all callers still get what they expect?
- What does the changed code call? Did the PR change an assumption those
  callees rely on, such as locking, ordering, retries, or idempotency?
- If the PR changes a type, an interface, a default or an error value, search
  for every other use of it.

Look for:

- Logic errors, wrong conditions, off-by-one, inverted checks.
- Errors that are dropped, swallowed, or handled in a way that hides failure.
- Nil dereferences, out-of-range access, use after close.
- Races, missing locks, lock order problems, goroutine leaks.
- Retry and transaction problems: an operation that was safe to retry and no
  longer is, partial updates left behind on failure.
- Resource leaks: files, sockets, maps, kernel objects not cleaned up.
- Behaviour changes that the PR description does not mention.
- New behaviour or a bug fix with no test that would fail without it.

Do not report:

- Style, naming, formatting, or comment wording.
- "Add more tests" without naming the exact untested behaviour.
- Problems in code the PR does not touch.
- Anything you could not confirm by reading the code.

For each finding, describe one concrete input or sequence of events that goes
wrong. If you cannot describe one, drop the finding.
