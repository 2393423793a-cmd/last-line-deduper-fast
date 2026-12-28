# Last-Line Deduper: fastest Node 22 dedup

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/2393423793a-cmd/last-line-deduper-fast/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/2393423793a-cmd/last-line-deduper-fast/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Bounty: [make.fun](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Keeps each distinct line of the input once, at its last occurrence, in the
order of those last occurrences. Byte-exact; LF is the only line end.

`main.ts` walks the input buffer backwards (the first meeting from the end
is a line's last occurrence) and compacts kept lines in place into the
suffix of the same buffer. One open-addressing table holds the distinct
lines seen so far: lines up to 8 bytes as their exact packed bytes, lines
of 9-64 bytes by two independent 32-bit hashes over every byte, and longer
lines by hash plus a full byte compare against their compacted copy. The
table doubles at 70% load. The compact shape was chosen by measuring
fresh-process CPU time, which is how each test case is run.

Run: `node main.ts` reads the only `/input/<id>.in` file and writes
`/output/<id>.out` (`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` override
the directories).
