# W13 FINAL 07 — Rev10 · Local Backend acceptance

PM approval is recorded by explicit -ApproveLocalQA execution. BA/PO recommends acceptance within the verified scope, not production release.

| ID | Decision | Evidence |
|---|---|---|
| 03.07 | DONE | B04 50/50 twice on pre-T01 candidate, T01 and T07 |
| 07.02 | DONE with reservation | B01–B08, T02: 99 validated constraints, 30 FK |
| 07.03 | DONE with reservation | 59 API inventory, 34/34 parity; Newman read 18 requests / 51 assertions / 9 routes |
| 07.04 | DONE local QA | B09.1–7, T01–T07, this PM/BA-PO decision |
| 07.05 | DONE local QA | B09 security scan, sample data, documentation, evidence hashes |

MASTER 49/71 -> 54/71 (76.06%); P4 20/24; independent Release Gate 9/9; no new task IDs.

## Evidence and limits

- T01 3890bd4: schema pair, migration 20261214-t01-order-code.sql. QA 55433 migrated, copied actual default to temp table, 9999/10000/10001 distinct, rollback sequence 1,false, 66 orders remain; 417 PASS. No device E2E, VARCHAR(20) retained.
- T02 aef8e66: [99 constraints](T02-constraints.csv), 36 CHECK / 30 FK / 19 PK / 14 UNIQUE, metadata validation only. Cluster clean schema/seed import preceded T01; migration tested separately.
- T03/T04 938d999: [accepted reservations](T03-T04-acceptance.md), historical admission and Newman write NOT RUN. T05/T06 9ea87e0: [accepted reservations](T05-T06-acceptance.md), no independent cloud provenance and supplemental ACL is not retrospective evidence. Avoid physical account deletion.
- Historical B09 Node20/24 parity, PostgreSQL B01–B08 evidence and security scan remain historical; final post-T01 Node20 regression 34 suites, 1120 tests, 920 PASS / 0 FAIL / 200 SKIP / 0 cancelled / 0 todo. No full SQL or Node24 rerun after T01. PM accepts this scope.
- B09 pre/post 19 tables digest equal, order sequence 132,true, zero fixtures/sessions/prepared, temporary permissions false. Both QA clusters stopped. T01/T02 on 55433 only.
- B09 inventory 59 unique routes, 59 coverage references, 59 contract references; not 100% code coverage. B05 actual transfer/scope, B06 actual review write/race/read, B07 provenance decision (not extra endpoint execution).
- B09 regex scan 53 reachable revisions; historical hits classified, .env ignored. Regex coverage limited; later T01–T06 commits restricted to schema/migration/evidence. Final changed-file scan performed by acceptance script.
- Tested candidate HEAD 9ea87e0, clean. [134-file pre-documentation manifest](T07-candidate-final.sha256), SHA256 8677B8737C66E5BC2B79F640308B8DB58B5414FDF38620E8F1A2D3C3F7CD5240. [Parity](T07-final-parity.csv). Manifest intentionally predates Rev10 document-only edits.
- T07-FINAL-EVIDENCE.zip SHA256 2CD9650EF6C55C9C4722F6F4C23320B8C87C38B992A47678FB2818A32AF3B322, seven files, local audit; raw TAP and other historical evidence remain in local audit, not included in this zip.

## Release handover (not authorized by this acceptance)

07.06 review main/PR and integrated candidate regression; 07.07 P4 applies T01 ALTER DEFAULT migration on verified Supabase target (no schema/seed reset), deploy; 07.08 cloud health, 401/403, actual business smoke. 08.07 device E2E. No push, merge, deploy or cloud DB changes by this commit. No Round 3.
