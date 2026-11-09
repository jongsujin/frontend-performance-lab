# Agent working agreement

## Ownership and model routing

- Sol is the primary implementation owner. Assign architecture, shared contracts, experiment correctness, measurement boundaries, Worker lifecycle, integration and final review to Sol.
- Terra and the existing adjacent Antigravity (`agy`) session may handle small, independent tasks or bounded work when conserving the primary session's tokens is useful. This is a routing preference, not a claim about comparative model pricing.
- Delegate work only with a task ID, prerequisites, exact owned paths, acceptance criteria and verification command. Give a concise task brief and relevant files rather than the entire conversation.
- Do not automatically start another Sol session for a small task. If a task requires changes to shared contracts or measurement semantics, return it to Sol instead of expanding a helper's scope.
- Use Orca for coordinating Orca sessions and workspaces. Inspect a session before sending work. Resolve current handles at execution time; do not persist terminal handles as durable identities.
- The adjacent agy session was at a project trust prompt when inspected on 2026-11-09. Do not click through trust or account approval on the user's behalf. Use Sol or Terra for independent progress while it is unavailable.

## Collaboration and integration

- One writer per file at a time. Sol owns shared types, dependency manifests, lockfiles and integration unless explicitly assigned otherwise.
- Delegate writable work into an isolated Orca worktree where possible. In a shared checkout, grant non-overlapping exact paths and prohibit branch switches, reset, commit or push by helpers; the coordinator owns integration.
- Helpers report changed files, verification results and unresolved risks. They must not alter unrelated user work or send external messages.
- Read `docs/PRD.md` and `docs/IMPLEMENTATION_TODOS.md` before implementation. The checklist tracks planned work; unchecked items are not implemented behavior.
- Use meaningful correctness tests for deterministic generation, strategy equivalence, statistics, cancellation and persistence. Do not add tests that merely reproduce static markup or fixed implementation details.
- Record measurement units, boundaries and unsupported states explicitly. Never label custom responsiveness measurements INP or Long Task totals TBT.
- Run verification appropriate to the change before claiming completion. Do not fabricate benchmark values, traces, deployment URLs or published articles.

## Delivery

- Use feature branches and reviewable PRs. Do not merge automatically unless requested.
- PR descriptions must explain the problem, resulting behavior, scope, verification and remaining work in Korean. Link the relevant checklist IDs and report commands actually run.
- A documentation PR must clearly state that application code, deployment and performance measurements are not included.
- Keep completed checkboxes backed by evidence. If a tool or session is unavailable, record that state rather than claiming work was delegated or completed.

## GitHub identity for this personal repository

- Use only `jongsujin` for GitHub actions in this repository. Never switch to or restore a different account for this work.
- Before committing or pushing, verify the active GitHub login and repository-local Git identity. Set local `user.name` to `jongsujin` and local `user.email` to `78890707+jongsujin@users.noreply.github.com`; do not inherit the corporate global identity.
- This checkout uses a repository-local credential helper through `gh auth git-credential`. Preserve the local override so the system Keychain helper cannot silently choose another account.
- Apply the same personal identity to any separate preview/source checkout created for this project. Do not change unrelated company repositories' Git configuration.
