# T01 - Order code overflow fix

- Classification: KT-03.
- PostgreSQL 15.20 QA port 55433: migration PASS.
- Boundary values 9999, 10000, 10001: PASS.
- Unique codes: 3/3.
- Sequence restored: 1, false.
- Original orders: 66.
- Node20 regression: 9 suites, 417 PASS, 0 FAIL, 0 SKIP.
- QA smart shutdown: PASS.
- Production migration: PENDING.
- VARCHAR(20) limit retained.
- Device E2E: NOT RUN.
- Rev9 candidate manifest is historical; refresh at T07.
