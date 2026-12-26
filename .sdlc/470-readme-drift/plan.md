# Plan: README drift (#470)

1. Re-read README Features and the merged-PR list; confirm each feature in code.
2. Add one plain-words bullet per missing feature, next to related bullets.
3. Check CLAUDE.md file list against `src/*.js` (no gaps found) and RESET.md (still accurate).
4. Test plan: no code changed; `npm test` and `npm run build` unchanged from main (2128 tests, build OK).
5. Rollback: revert the commit (README only).
