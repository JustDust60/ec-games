# Issue tracker: GitHub

Issues and specifications for this repo live in GitHub Issues for `JustDust60/ec-games`. Use the `gh` CLI from the clone; use `--repo JustDust60/ec-games` when operating outside it.

## Conventions

- Create an issue: `gh issue create --title "..." --body-file /path/to/body.md`. Put multiline Markdown in a file and preserve actual newlines.
- Read an issue: `gh issue view <number> --json number,title,body,labels,comments`.
- List open issues: `gh issue list --state open --json number,title,body,labels,comments`. Add label filters as appropriate.
- Add a child issue: `gh issue edit <parent> --add-sub-issue <child>`. Where sub-issues are unavailable, put `Part of #<parent>` at the top of the child body and add a task-list link in the parent.
- Comment: `gh issue comment <number> --body-file /path/to/comment.md`.
- Add/remove labels: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`.
- Close resolved work: `gh issue close <number> --comment "..."`.
- Specifications published by `to-spec` use `ready-for-agent`; ensure this label exists before applying it. No general triage-label vocabulary is configured because `triage` is not installed.

## Pull requests as a triage surface

**PRs as a request surface: no.**

GitHub issues and pull requests share a number space. Resolve ambiguous references with `gh pr view <number>` and fall back to `gh issue view <number>`.

## Skill operations

- “Publish to the issue tracker” means create a GitHub issue.
- “Fetch the relevant ticket” means read the issue, its comments, and its relationships.
- Keep the integration branch and ticket references together. When a pull request closes the work, reference the spec and tickets with closing keywords; otherwise close completed issues explicitly after validation.

<!-- zoetrope-tracking:start -->
## Optional Zoetrope tracking

When local tracking is enabled for the current goal, coordinators use `zoetrope-tracking` on startup/resume to check local opt-in and bind only that exact goal's selected sources. GitHub remains the issue tracker; `docs/resume-checkpoint.md#Tasks` is the current revision's local working projection, with links to published tickets when available. Do not bind historical revisions by default.

Workers maintain their assigned ordinary task's status, owner and dependencies at meaningful transitions. Source status is reported work; it never verifies an outcome. Runtime paths and session identities stay in local state.
<!-- zoetrope-tracking:end -->

## Dependencies

Prefer GitHub's native issue dependencies. Add an edge with `gh api --method POST repos/JustDust60/ec-games/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. Obtain the numeric database ID with `gh api repos/JustDust60/ec-games/issues/<blocker-number> --jq .id`.

Where native dependencies are unavailable, put `Blocked by: #<number>, ...` at the top of the ticket body. A ticket becomes available only when all its blockers are resolved. Claim work with `gh issue edit <number> --add-assignee @me`.

## Local-only source materials

Do not attach or copy the full local-only teacher guide, brief, or JSON contract into public issues. Link to the repository's local source references and summarize only the implementation decisions needed by the ticket.
