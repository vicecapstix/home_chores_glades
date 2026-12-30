# Spec: #499 saving goal ETA
Behaviour: goalEta(member, reward, history, now) = (cost - points) / (points earned in the last 4 weeks / 28 days). Returns "Ready to request!" when affordable, "" with no recent pace (<= 0 points in 4 weeks), "about N day(s)" under 14 days, else "about N weeks". goalHTML gets optional history/now args and appends "· about N weeks to go" under the goal text when not ready and an ETA exists.
UI: member chip (render.js), TV goal line (tv.js, from history passed in), Rewards modal and My progress (admin sees any member's). Display only; READONLY/TV same output, no writes.
Data: none. Security: all text via esc() (reward name already escaped; ETA is generated numbers/words). Cost: none (history already loaded). No concerns.
Note: pace uses points earned in the last 4 whole-or-partial weeks via memberWeeks; a pause/away week simply lowers the average.
