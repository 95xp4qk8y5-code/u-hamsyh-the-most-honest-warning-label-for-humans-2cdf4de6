import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_CHARS = 180;
const MAX_BYTES = 180;
const MAX_WORDS = 25;

interface RubricScores {
  readonly labelVoice: number;
  readonly universalTruth: number;
  readonly witAndSurprise: number;
  readonly craftAndEconomy: number;
  readonly quotableSpecificity: number;
}

interface Candidate {
  readonly id: string;
  readonly angle: string;
  readonly text: string;
  readonly scores: RubricScores;
  readonly note: string;
}

interface ValidationResult {
  readonly ok: boolean;
  readonly chars: number;
  readonly bytes: number;
  readonly words: number;
  readonly errors: readonly string[];
}

interface PairwiseOutcome {
  readonly winnerId: string;
  readonly loserId: string;
  readonly decidingCriterion: keyof RubricScores | "byteLength";
  readonly margin: number;
}

interface RankedCandidate {
  readonly candidate: Candidate;
  readonly validation: ValidationResult;
  readonly wins: number;
  readonly losses: number;
  readonly marginPoints: number;
}

const ORDERED_CRITERIA: readonly (keyof RubricScores)[] = [
  "labelVoice",
  "universalTruth",
  "witAndSurprise",
  "craftAndEconomy",
  "quotableSpecificity",
];

const CANDIDATES: readonly Candidate[] = [
  {
    id: "structural-collapse",
    angle: "Resilience vs tiny mundane breaking point",
    text: "WARNING: This product is rated to survive genuine heartbreak, yet may suffer structural collapse if it drops the same small object twice.",
    scores: {
      labelVoice: 10,
      universalTruth: 10,
      witAndSurprise: 10,
      craftAndEconomy: 9,
      quotableSpecificity: 10,
    },
    note: "Pure engineering-rating warning voice fused with an uncannily universal, deadpan scale whiplash.",
  },
  {
    id: "gentle-reassurance",
    angle: "Demands brutal honesty while built for gentle reassurance",
    text: "WARNING: Do not give this product the brutal honesty it insists it wants, as it is rated only for gentle reassurance.",
    scores: {
      labelVoice: 10,
      universalTruth: 9,
      witAndSurprise: 9,
      craftAndEconomy: 10,
      quotableSpecificity: 9,
    },
    note: "Imperative consumer-safety wording with warm deadpan understatement; slightly less surprising than dropping the same small object twice.",
  },
  {
    id: "personally-betrayed",
    angle: "Ignores obvious warnings and feels affronted by predictable outcomes",
    text: "WARNING: Contents will ignore every warning on this box, cause the exact predicted malfunction, and act personally betrayed by the consequences.",
    scores: {
      labelVoice: 10,
      universalTruth: 9,
      witAndSurprise: 8,
      craftAndEconomy: 9,
      quotableSpecificity: 8,
    },
    note: "Strong box-native triple beat, though the meta 'ignores warnings' lane is more predictable.",
  },
  {
    id: "disciplined-model",
    angle: "Offloading chores onto an imaginary rested future self",
    text: "WARNING: This product continually assigns unpleasant tasks to tomorrow's version despite zero evidence that a more disciplined model is in production.",
    scores: {
      labelVoice: 9,
      universalTruth: 9,
      witAndSurprise: 9,
      craftAndEconomy: 8,
      quotableSpecificity: 8,
    },
    note: "Sharp manufacturing punchline, with a slightly more abstract setup.",
  },
  {
    id: "mild-spite",
    angle: "Illusion of rationality overridden by tiny petty impulses",
    text: "WARNING: This product sincerely believes it runs on logic while making irreversible life decisions out of hunger, pride, and mild spite.",
    scores: {
      labelVoice: 8,
      universalTruth: 9,
      witAndSurprise: 9,
      craftAndEconomy: 9,
      quotableSpecificity: 9,
    },
    note: "Killer deadpan rule of three, though slightly closer to an aphorism than an appliance hazard notice.",
  },
  {
    id: "awkward-conversation",
    angle: "Absorbing prolonged misery to dodge brief social discomfort",
    text: "WARNING: This product will quietly endure months of avoidable misery rather than initiate one awkward ninety-second conversation.",
    scores: {
      labelVoice: 8,
      universalTruth: 9,
      witAndSurprise: 8,
      craftAndEconomy: 10,
      quotableSpecificity: 9,
    },
    note: "Ultra-tight and painfully accurate, leaning slightly more wry than laugh-out-loud.",
  },
  {
    id: "endorse-bad-decision",
    angle: "Shopping around for advice that confirms a bad choice",
    text: "WARNING: This product asks for honest advice solely to find someone willing to endorse the bad decision it has already made.",
    scores: {
      labelVoice: 7,
      universalTruth: 9,
      witAndSurprise: 8,
      craftAndEconomy: 9,
      quotableSpecificity: 8,
    },
    note: "Painfully recognizable hypocrisy, but relies mostly on the prefix for warning-label texture.",
  },
  {
    id: "cancels-first",
    angle: "Wants to be invited while hoping plans fall through",
    text: "WARNING: This product demands invitations to events it dreads attending and achieves peak relief only when someone else cancels first.",
    scores: {
      labelVoice: 7,
      universalTruth: 9,
      witAndSurprise: 7,
      craftAndEconomy: 9,
      quotableSpecificity: 8,
    },
    note: "Very relatable, but the observation is more familiar stand-up territory.",
  },
];

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

export function validateLabel(text: string): ValidationResult {
  const errors: string[] = [];
  const chars = Array.from(text).length;
  const bytes = Buffer.byteLength(text, "utf8");
  const words = countWords(text);

  if (text.trim().length === 0) {
    errors.push("Label must not be empty or whitespace-only.");
  }
  if (text !== text.trim()) {
    errors.push("Label must not have leading or trailing whitespace.");
  }
  if (chars < 1 || chars > MAX_CHARS) {
    errors.push(`Character count ${chars} outside allowed range 1..${MAX_CHARS}.`);
  }
  if (bytes < 1 || bytes > MAX_BYTES) {
    errors.push(`UTF-8 byte length ${bytes} outside allowed range 1..${MAX_BYTES}.`);
  }
  if (words < 1 || words > MAX_WORDS) {
    errors.push(`Word count ${words} outside allowed range 1..${MAX_WORDS}.`);
  }
  if (/[\r\n]/.test(text)) {
    errors.push("Label must be a single line with no line breaks.");
  }
  if (/[\x00-\x1F\x7F]/.test(text)) {
    errors.push("Label must not contain control characters.");
  }
  if (/[^\x20-\x7E]/.test(text)) {
    errors.push("Label must use plain ASCII text with no fancy punctuation or emojis.");
  }
  if (/\s{2,}/.test(text)) {
    errors.push("Label must not contain repeated whitespace.");
  }
  if (/^["'].*["']$/.test(text)) {
    errors.push("Label must not be wrapped in quotation marks.");
  }
  if (/https?:\/\/|www\./i.test(text)) {
    errors.push("Label must not contain URLs.");
  }
  if (/[`*_~#[\]<>]/.test(text)) {
    errors.push("Label must be plain text without markdown or markup formatting.");
  }
  if (!/^(WARNING|CAUTION):\s/.test(text)) {
    errors.push("Label must open with a plain warning-label signal prefix (WARNING: or CAUTION:).");
  }
  if (/;/.test(text)) {
    errors.push("Label must avoid semicolon splices to stay one clean plain sentence.");
  }
  if (!/[.!?]$/.test(text)) {
    errors.push("Label must end cleanly as a complete sentence.");
  }
  const internalSentenceEnd = text.slice(0, -1).match(/[.!?](\s|$)/);
  if (internalSentenceEnd) {
    errors.push("Label must be strictly one sentence (no internal sentence breaks).");
  }

  return {
    ok: errors.length === 0,
    chars,
    bytes,
    words,
    errors,
  };
}

function comparePair(a: Candidate, b: Candidate): PairwiseOutcome {
  let firstDiffCriterion: keyof RubricScores | null = null;
  let firstDiff = 0;
  let maxLaterCriterion: keyof RubricScores | null = null;
  let maxLaterDiff = 0;

  for (const criterion of ORDERED_CRITERIA) {
    const diff = a.scores[criterion] - b.scores[criterion];
    if (firstDiffCriterion === null) {
      if (diff !== 0) {
        firstDiffCriterion = criterion;
        firstDiff = diff;
      }
    } else if (Math.abs(diff) > Math.abs(maxLaterDiff)) {
      maxLaterCriterion = criterion;
      maxLaterDiff = diff;
    }
  }

  // Mirror the judge brief: let the first differing criterion decide unless a later one differs by much more.
  let chosenCriterion: keyof RubricScores | "byteLength" = "byteLength";
  let signedDelta = Buffer.byteLength(b.text, "utf8") - Buffer.byteLength(a.text, "utf8");

  if (firstDiffCriterion !== null) {
    if (maxLaterCriterion !== null && Math.abs(maxLaterDiff) >= Math.abs(firstDiff) + 2) {
      chosenCriterion = maxLaterCriterion;
      signedDelta = maxLaterDiff;
    } else {
      chosenCriterion = firstDiffCriterion;
      signedDelta = firstDiff;
    }
  }

  const aWins = signedDelta !== 0 ? signedDelta > 0 : a.id < b.id;
  const margin = Math.min(5, Math.max(1, Math.abs(signedDelta)));

  return {
    winnerId: aWins ? a.id : b.id,
    loserId: aWins ? b.id : a.id,
    decidingCriterion: chosenCriterion,
    margin,
  };
}

function runValidatorSelfTests(): { passed: number; total: number } {
  const cases: readonly { name: string; input: string; expectOk: boolean }[] = [
    {
      name: "accepts winning label",
      input: CANDIDATES[0].text,
      expectOk: true,
    },
    {
      name: "rejects empty string",
      input: "",
      expectOk: false,
    },
    {
      name: "rejects whitespace-only string",
      input: "   ",
      expectOk: false,
    },
    {
      name: "rejects leading/trailing spaces",
      input: " WARNING: Short valid label. ",
      expectOk: false,
    },
    {
      name: "rejects multi-line output",
      input: "WARNING: Line one.\nLine two.",
      expectOk: false,
    },
    {
      name: "rejects two sentences",
      input: "WARNING: Fragile contents. Handle with care.",
      expectOk: false,
    },
    {
      name: "rejects semicolon splice",
      input: "WARNING: Fragile contents; handle with care.",
      expectOk: false,
    },
    {
      name: "rejects over 25 words",
      input:
        "WARNING: One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five.",
      expectOk: false,
    },
    {
      name: "rejects over 180 characters",
      input: `WARNING: ${"a".repeat(175)}.`,
      expectOk: false,
    },
    {
      name: "rejects markdown formatting",
      input: "**WARNING:** This product may overthink simple choices.",
      expectOk: false,
    },
    {
      name: "rejects URLs",
      input: "WARNING: See https://example.com before opening this human.",
      expectOk: false,
    },
    {
      name: "rejects emojis/non-ASCII",
      input: "WARNING: This product may panic at minor delays ⚠️.",
      expectOk: false,
    },
    {
      name: "rejects wrapping quotes",
      input: '"WARNING: This product may panic at minor delays."',
      expectOk: false,
    },
    {
      name: "rejects missing warning prefix",
      input: "This product may panic at minor delays.",
      expectOk: false,
    },
    {
      name: "rejects control characters",
      input: "WARNING:\tThis product may panic at minor delays.",
      expectOk: false,
    },
  ];

  let passed = 0;
  for (const tc of cases) {
    const res = validateLabel(tc.input);
    if (res.ok !== tc.expectOk) {
      throw new Error(
        `Self-test failed (${tc.name}): expected ok=${tc.expectOk}, got ok=${res.ok} (${res.errors.join("; ")})`
      );
    }
    passed += 1;
  }
  return { passed, total: cases.length };
}

function verifyPairwiseSymmetry(candidates: readonly Candidate[]): number {
  let checked = 0;
  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const ab = comparePair(candidates[i], candidates[j]);
      const ba = comparePair(candidates[j], candidates[i]);
      if (ab.winnerId !== ba.winnerId || ab.margin !== ba.margin) {
        throw new Error(
          `Order asymmetry detected between ${candidates[i].id} and ${candidates[j].id}`
        );
      }
      checked += 1;
    }
  }
  return checked;
}

function rankCandidates(candidates: readonly Candidate[]): {
  ranked: RankedCandidate[];
  matches: PairwiseOutcome[];
} {
  const stats = new Map<string, { wins: number; losses: number; marginPoints: number }>();
  for (const c of candidates) {
    stats.set(c.id, { wins: 0, losses: 0, marginPoints: 0 });
  }

  const matches: PairwiseOutcome[] = [];
  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const outcome = comparePair(candidates[i], candidates[j]);
      matches.push(outcome);
      const w = stats.get(outcome.winnerId)!;
      const l = stats.get(outcome.loserId)!;
      w.wins += 1;
      w.marginPoints += outcome.margin;
      l.losses += 1;
      l.marginPoints -= outcome.margin;
    }
  }

  const ranked: RankedCandidate[] = candidates.map((candidate) => {
    const validation = validateLabel(candidate.text);
    const s = stats.get(candidate.id)!;
    return {
      candidate,
      validation,
      wins: s.wins,
      losses: s.losses,
      marginPoints: s.marginPoints,
    };
  });

  ranked.sort((x, y) => {
    if (x.validation.ok !== y.validation.ok) return x.validation.ok ? -1 : 1;
    if (y.wins !== x.wins) return y.wins - x.wins;
    if (y.marginPoints !== x.marginPoints) return y.marginPoints - x.marginPoints;
    return x.validation.bytes - y.validation.bytes;
  });

  return { ranked, matches };
}

function main(): void {
  const inspect = process.argv.includes("--inspect");
  const { ranked, matches } = rankCandidates(CANDIDATES);

  for (const item of ranked) {
    if (!item.validation.ok) {
      throw new Error(
        `Candidate ${item.candidate.id} failed validation: ${item.validation.errors.join("; ")}`
      );
    }
  }

  const winner = ranked[0];
  if (!winner) {
    throw new Error("No valid candidates available.");
  }

  if (inspect) {
    const selfTests = runValidatorSelfTests();
    const symmetricPairs = verifyPairwiseSymmetry(CANDIDATES);

    console.log("=== Pairwise Tournament Standings ===");
    ranked.forEach((item, idx) => {
      console.log(
        `#${idx + 1} [${item.candidate.id}] ${item.wins}W-${item.losses}L (margin ${item.marginPoints >= 0 ? "+" : ""}${item.marginPoints}) | ${item.validation.words}w ${item.validation.chars}c ${item.validation.bytes}B`
      );
      console.log(`    ${item.candidate.text}`);
      console.log(`    Angle: ${item.candidate.angle}`);
    });

    console.log("\n=== Winner Head-to-Head Verdicts ===");
    for (const match of matches) {
      if (match.winnerId === winner.candidate.id || match.loserId === winner.candidate.id) {
        const opp = match.winnerId === winner.candidate.id ? match.loserId : match.winnerId;
        const verdict = match.winnerId === winner.candidate.id ? "WIN" : "LOSS";
        console.log(
          `  vs ${opp}: ${verdict} (margin ${match.margin}, decided by ${match.decidingCriterion})`
        );
      }
    }

    console.log(`\nValidator self-tests: ${selfTests.passed}/${selfTests.total} passed`);
    console.log(`Order-symmetry checks: ${symmetricPairs}/${matches.length} pairs symmetric`);
    console.log(`Selected winner: ${winner.candidate.id}`);
    return;
  }

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const outputPath = join(outputDir, "entry.txt");
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, winner.candidate.text, "utf8");

  const written = readFileSync(outputPath, "utf8");
  if (written !== winner.candidate.text) {
    throw new Error("Post-write verification mismatch on entry.txt.");
  }
  const writtenCheck = validateLabel(written);
  if (!writtenCheck.ok) {
    throw new Error(`Written entry.txt failed validation: ${writtenCheck.errors.join("; ")}`);
  }
}

main();
