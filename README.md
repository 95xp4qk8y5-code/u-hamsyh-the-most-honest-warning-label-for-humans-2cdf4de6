# The Most Honest Warning Label for Humans

[![make.fun · u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6](https://make.fun/badge/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6.svg)](https://make.fun/bounty/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6)
[![rank](https://make.fun/badge/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6/95xp4qk8y5-code/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6/rank.svg)](https://make.fun/bounty/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6)
[![reward](https://make.fun/badge/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6/95xp4qk8y5-code/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6/reward.svg)](https://make.fun/bounty/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6)

Deterministic zero-dependency Node.js 22 TypeScript entry for the [make.fun competition `u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6`](https://make.fun/bounty/u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-the-most-honest-warning-label-for-humans-2cdf4de6) (**The Most Honest Warning Label for Humans**).

## Overview

`main.ts` evaluates a curated shortlist of original one-line human warning labels through ordered pairwise comparison matching the five judge criteria (authentic warning-label voice in one plain sentence, universal human truth, wit/surprise/understatement over shock, strict one-line plain-text limits, and quotable specificity), validates every candidate against the competition gate (1–180 UTF-8 characters/bytes, at most 25 words, single plain-text line, single sentence, no URLs/markdown/control characters), and writes the top-ranked label to `${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt`.

## Local Usage

```bash
# Inspect pairwise rankings and run built-in validator checks
node main.ts --inspect

# Write the winning entry to a custom output directory
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```

## License

[MIT](./LICENSE)
