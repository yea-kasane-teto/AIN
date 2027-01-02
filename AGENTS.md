# Agent Guideline

## Communication
- Respond to users in Korean.
- Write commit messages and PR titles/descriptions in Korean, except required syntax and technical terms.
- Report changes, verification results, and unresolved issues concisely.

## Workflow
- Read relevant code, docs, and repository instructions before editing.
- Follow existing architecture and conventions.
- Limit changes to the requested scope.
- Preserve unrelated user changes.
- Never commit secrets.
- Commit, push, merge, or publish only when authorized by the task.
- Never force-push, rewrite history, or delete remote branches without explicit authorization.

## Branching: Git Flow
- `main`: stable releases.
- `develop`: integration; initially branch from `main`.
- `feature/<name>`: branch from the latest `origin/develop` for routine changes. Squash merge the PR into `develop` and start the next task from the updated base.
- `release/<version>`: branch from `origin/develop`. Merge into `main` by PR and tag the release on `main`. Bring any release-only fixes back to `develop` by separate PR.
- `hotfix/<name>`: branch from the latest `origin/main` and squash merge the fix into `main` by PR. Apply the fix to `develop` and any affected active release as described below.
- Check the current branch and working tree before changes.
- Reuse a suitable existing work branch; otherwise create the appropriate branch.
- Avoid direct commits to `main` or `develop`.
- Use lowercase English branch names with hyphens; optionally include an issue number.
- Use PRs for changes to `develop` and `main`. Follow branch protection, review and CI requirements.

## Merge history
- Fetch with `git fetch origin` before branching or merging. Check the target and source tips. Review both `git log --oneline <base>..<head>` and `git diff --stat <base>...<head>` against the current target. Stop if unrelated commits or unexpected merge ancestors appear, even when the file diff looks correct.
- Merge each PR once on GitHub. Do not pre-merge into a local target branch or repeat the merge after the PR lands. Use a temporary worktree for local integration checks.
- For a direct `develop` to `main` release, use a merge commit that preserves the shared ancestry. Do not squash the long-lived `develop` branch or merge `main` back into `develop` just to synchronize them.
- Never merge a `main`-based hotfix branch directly into `develop` or a release branch. For each affected target, create a fresh branch from its latest remote tip, cherry-pick only the missing fix commits with `git cherry-pick -x <fix-sha>`, verify the changes and open a separate PR. Use the landed squash commit for a squashed hotfix. Skip targets that already contain the fix.
- After a PR lands, fetch again. With the matching local target checked out, run `git merge --ff-only origin/<target>` and verify `git rev-list --left-right --count HEAD...origin/<target>` reports two zeros. If the histories diverge or the local branch is ahead, preserve local work and report the difference. Do not create a reconciliation merge, reset the branch or force-push to make the graph look cleaner.

## Commits: Conventional Commits
- Write commit subjects and bodies in Korean; keep Conventional Commits types, scopes, issue keywords, and technical identifiers in English.
Format: `<type>(<scope>): <description>`
- Scope is optional.
- Use a concise Korean description without a trailing period.
- Separate unrelated changes into distinct commits.
- Use these types:
  - `feat`: new functionality
  - `fix`: bug fix
  - `docs`: documentation
  - `style`: formatting only; no behavior change
  - `refactor`: restructuring without feature or bug changes
  - `test`: tests
  - `chore`: other maintenance
  - `perf`: performance
  - `build`: build system or dependencies
  - `ci`: CI/CD
  - `revert`: undo a prior change
- Mark breaking changes with `!` before `:`.
- Explain breaking changes and migration steps in a `BREAKING CHANGE:` footer.

## Verification
- Run relevant repository checks for changed behavior.
- Add or update tests when needed.
- Investigate failures; distinguish existing failures from regressions.
- Never claim unrun checks passed.
- State any verification limits.

## Pull Requests
- Use a Conventional Commits title.
- Describe the purpose, changes, and actual verification results.
- Link relevant issues.

- Reference relevant issues in the commit body using `Refs: #<number>`.
- Use `Closes: #<number>` only when the commit fully resolves the issue and automatic closure is intended.
- Never invent issue numbers.
