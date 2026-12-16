# How a run's completion is counted

"11 of 14" means the same on every screen: the collection, Find, search results and the run page. One function, `runStats` in `src/lib/run-stats.ts`, applies these rules, and `tests/run-stats.test.ts` checks each one.

## The rules

1. **The count is the main run's released issues.** An issue is released once its release date has passed, or when it has no date. Each page works this out when it loads, so an issue moves from "still to come" into the count on the day it comes out.
2. **An issue counts once, however many copies you have.** Owning Cover A and Cover C of #1, or a 2nd printing of #3 instead of the first, counts that issue as owned.
3. **Upcoming issues are shown but not counted.** They are never missing, and they appear as "still to come".
4. **Annuals, specials, one-shots and collected editions are counted separately.** They don't change the main run's figure. The ones you own show as "extras owned", and extra covers you own show as variants.
5. **A run that has no main issues is counted by what it has.** A run that is only a one-shot, such as Gehenna in Tokyo or Gray Lady, counts its one-shots and specials. Collected editions still don't count.

**Missing** is the released main-run issues you don't own, including ones you want. **Complete** means you own every released main-run issue, and the run has at least one.

## An example

A run has #1 to #12, with #11 and #12 not out yet, and an Annual #1. You own #1 in two covers and the Annual.

- Completion is **1 of 10**: #11 and #12 aren't out, and the annual isn't part of the main run.
- 9 are missing, 2 are still to come, and 1 extra is owned.
- The second cover of #1 shows as a variant, not as a second issue.
