# Plan #431
Files: `src/cheer.js`, `src/mydone.js`, `tests/banner-switch-user.test.js` (new).
Steps: 1) failing tests committed; 2) track the member each banner was shown for and hide on change; 3) `npm test`, `build:pages`.
Test plan: Bo's banners shown, render as Al, both hidden; same member keeps banner.
Rollback: revert the PR; display only.
