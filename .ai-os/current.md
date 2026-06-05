---
schema_version: 0.1.0
contract_version: 0.1.0
starter_version: 0.1.0
canonical_state: bootstrap
active_sprint: v0.1.0-starter
active_project: ev-calculator
active_issue: EV-018
gate_state: gate_passed
next_action: EV-018 커밋 / EV-019(요금+할인) / EV-015(공유) — 사용자 선택
failure_context: no-prior-failure
handoff_context: EV-018 gate_passed (결제 최상단·테두리 통일 완료, 미커밋)
updated_at: 2026-06-05
---

# Current Work Surface

## start_read_order

1. `AGENTS.md`
2. `.ai-os/current.md`
3. `.ai-os/memory/session/handoff.md`

## work_read_order

Read this before durable work, file edits, verification, or gate claims.

1. `.ai-os/status-board.md`
2. `.ai-os/failure-index.md`
3. `.ai-os/issue-index.md`
4. `.ai-os/artifact-index.md`
5. `.ai-os/memory-index.md`
6. `.ai-os/standards/communication.md`
7. `.ai-os/standards/visualization.md`
8. `.ai-os/standards/agent-invocation.md`
9. `.ai-os/standards/artifact-standard.md`
10. `.ai-os/standards/writing-style.md`
11. `.ai-os/projects.yaml`
12. `projects/ev-calculator/issues/EV-005.md`
13. `projects/ev-calculator/issues/EV-006.md`
14. `projects/ev-calculator/issues/EV-007.md`
15. `projects/ev-calculator/issues/EV-008.md`
16. `projects/ev-calculator/issues/EV-009.md`
17. `projects/ev-calculator/issues/EV-014.md`
18. `projects/ev-calculator/issues/EV-011.md`
19. `projects/ev-calculator/issues/EV-016.md`
20. `projects/ev-calculator/issues/EV-018.md`

## Rule

This starter begins with the default `common` project and the `COM` namespace. Create your first issue with `node scripts/pokit-issue-create.mjs --title "첫 작업"`, or create your own project with `node scripts/pokit-project-create.mjs --key my-project --name "My Project" --namespace MYP`.
