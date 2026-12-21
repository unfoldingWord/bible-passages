import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ALLOW_PUNCTUATION,
  BOOK_CODES,
  FULL_STOPS,
  QUOTATION_MARKS,
  finalStopProblems,
  quoteProblems,
  LENGTH_FLOOR_CHARS,
  LENGTH_RATIO_MAX,
  SCRIPT_BY_TAG,
  englishLeak,
  formatProblems,
  leakProblems,
  lengthProblems,
  scriptProblems,
  titleProblems,
} from "../scripts/lib/gates.ts";
import { LANGUAGES } from "../scripts/lib/translate.ts";
import { codePoint, FORMAT_ALLOWED } from "../scripts/lib/format.ts";
import { LINE_BREAKS, REFUSED } from "./fixtures/invisibles.ts";

const fixture = <T>(name: string): T =>
  JSON.parse(
    readFileSync(new URL(`fixtures/gates/${name}`, import.meta.url), "utf8")
  ) as T;

type Pair = { tag: string; en: string; value: string };
const correct = fixture<{ pairs: Pair[] }>("correct.json").pairs;
const defects = fixture<{
  cases: (Pair & { why: string; problem: string })[];
}>("defects.json").cases;

describe("title translation gates (ported from tc-mobile)", () => {
  it("knows the script of every v0.1 language", () => {
    expect(Object.keys(SCRIPT_BY_TAG).sort()).toEqual(
      Object.keys(LANGUAGES).sort()
    );
  });

  it("passes a correct title in every v0.1 language", () => {
    expect(correct.map((p) => p.tag).sort()).toEqual(
      Object.keys(LANGUAGES).sort()
    );
    for (const p of correct)
      expect(titleProblems(p.tag, p.en, p.value), p.tag).toEqual([]);
  });

  it("catches every defect fixture with its own problem", () => {
    for (const d of defects)
      expect(titleProblems(d.tag, d.en, d.value), d.why).toContain(d.problem);
  });

  it("(a) lets a title through that differs from English", () => {
    expect(englishLeak("Avoid Divisions", "Evitar las divisiones")).toEqual([]);
    // A title with no letters, such as a bare reference, is not a leak.
    expect(englishLeak("TIT 1:4", "TIT 1:4")).toEqual([]);
  });

  it("(b) exempts a scripture reference by its USFM book code", () => {
    expect(scriptProblems("ar", "تحيات بولس TIT 1:4")).toEqual([]);
    expect(scriptProblems("ru", "Приветствие (1CO 13:4–7)")).toEqual([]);
    expect(new Set(BOOK_CODES).size).toBe(66);
    for (const code of BOOK_CODES)
      expect(scriptProblems("ar", `تحيات ${code} 1:4`), code).toEqual([]);
    // Any other capitalised word with a number is still checked.
    expect(scriptProblems("ar", "تحيات GOD 1")).toEqual([
      'stray "GOD" outside Arabic',
    ]);
    expect(scriptProblems("ru", "Приветствие ALL 12")).toEqual([
      'stray "ALL" outside Cyrillic',
    ]);
    // A code inside a longer token is not a reference.
    expect(scriptProblems("ar", "تحيات XTIT 1:4")).toEqual([
      'stray "XTIT" outside Arabic',
    ]);
    // A lower-case or longer word is not a book code.
    expect(scriptProblems("ar", "تحيات Tit 1:4")).toEqual([
      'stray "Tit" outside Arabic',
    ]);
  });

  it("(b) allows a Latin word only through a reasoned per-language entry", () => {
    const allow = { Titus: "a test entry" };
    expect(scriptProblems("ar", "بولس يحيي Titus", allow)).toEqual([]);
    // The entry silences that word only.
    expect(scriptProblems("ar", "Paul يحيي Titus", allow)).toEqual([
      'stray "Paul" outside Arabic',
    ]);
    // A title of allowlisted words alone still has none of its own script.
    expect(scriptProblems("ar", "Titus", allow)).toEqual(["no Arabic letters"]);
    expect(scriptProblems("ar", "TIT 1:4")).toEqual([]);
  });

  it("(b) accepts marks inside words (Devanagari vowel signs, Arabic harakat)", () => {
    expect(scriptProblems("hi", "तीतुस")).toEqual([]);
    expect(scriptProblems("ar", "يُحَيِّي")).toEqual([]);
  });

  it("(b) refuses a language with no known script", () => {
    expect(scriptProblems("de", "Grüße")).toEqual(["no script known for de"]);
  });

  it(`(c) holds the estimated ratio exactly: ${LENGTH_RATIO_MAX} times English passes, a character more fails`, () => {
    const en = "a".repeat(20);
    const budget = Math.floor(20 * LENGTH_RATIO_MAX);
    expect(lengthProblems(en, "a".repeat(budget))).toEqual([]);
    expect(lengthProblems(en, "a".repeat(budget + 1))).toEqual([
      `${budget + 1} characters over a budget of ${budget}`,
    ]);
  });

  it(`(c) gives a short English title at least ${LENGTH_FLOOR_CHARS} characters`, () => {
    expect(lengthProblems("Go", "a".repeat(LENGTH_FLOOR_CHARS))).toEqual([]);
    expect(lengthProblems("Go", "a".repeat(LENGTH_FLOOR_CHARS + 1))).toEqual([
      `${LENGTH_FLOOR_CHARS + 1} characters over a budget of ${LENGTH_FLOOR_CHARS}`,
    ]);
  });

  it("(d) passes plain text, typographic apostrophes and punctuation", () => {
    expect(leakProblems("L’héritage de la grâce, selon Paul")).toEqual([]);
    expect(leakProblems("保罗问候提多，他在信仰上的真儿子")).toEqual([]);
  });

  // #181: the leak gate refused only CR, LF and tab, so an AI translation
  // with any other line break, control or invisible format character passed.
  // Each character goes inside a correct title, where trim() cannot hide it.
  const inside = (p: Pair, c: string) => {
    const at = [...p.value].findIndex((x) => /\s/u.test(x));
    const chars = [...p.value];
    // Chinese has no spaces: put it after the second character.
    const i = at > 0 ? at : 2;
    return [...chars.slice(0, i), c, ...chars.slice(i)].join("");
  };

  it.each(LINE_BREAKS)("(d) refuses %s as a line break", (_name, c) => {
    for (const p of correct) {
      const value = inside(p, c);
      expect(value.trim().normalize("NFC"), p.tag).toBe(value);
      expect(titleProblems(p.tag, p.en, value), p.tag).toEqual(["line break"]);
    }
  });

  it.each(REFUSED)("(g) refuses %s in every v0.1 language", (_name, c) => {
    for (const p of correct) {
      const value = inside(p, c);
      expect(value.trim().normalize("NFC"), p.tag).toBe(value);
      expect(titleProblems(p.tag, p.en, value), p.tag).toEqual([
        `format or control character ${codePoint(c)}`,
      ]);
    }
  });

  it("(g) allows the joiners Hindi and Arabic use, and only there", () => {
    const zwnj = "\u{200C}";
    const zwj = "\u{200D}";
    // परमेश्वर (God) as Door43's Hindi tW writes it, with ZWJ after the
    // virama: data/glossaries/hi/1CO.json, kt/god.
    const god = "परमेश्\u{200D}वर";
    expect(titleProblems("hi", "The grace of God", `${god} का अनुग्रह`)).toEqual(
      []
    );
    expect(
      titleProblems("hi", "The grace of God", `परमेश्${zwnj}वर का अनुग्रह`)
    ).toEqual([]);
    expect(
      titleProblems("ar", "Paul greets Titus", `بولس يُحيّي${zwnj} تيطس`)
    ).toEqual([]);
    expect(
      titleProblems("ar", "Paul greets Titus", `بولس يُحيّي${zwj} تيطس`)
    ).toEqual(["format or control character U+200D"]);
    for (const p of correct.filter((p) => p.tag !== "ar" && p.tag !== "hi"))
      for (const c of [zwnj, zwj])
        expect(titleProblems(p.tag, p.en, inside(p, c)), p.tag).toEqual([
          `format or control character ${codePoint(c)}`,
        ]);
  });

  // #179 item 2 and #188's review: each visible Arabic sign the allowance
  // lets through passes a whole Arabic title, so the allowance cannot become
  // dead or wrong without a test failing. Which signs stay is decided when
  // real Arabic titles exist (#64); this pins the allowance as it is.
  const ARABIC_SIGNS: [string, string][] = [
    ["ARABIC NUMBER SIGN", "\u{0600}"],
    ["ARABIC SIGN SANAH", "\u{0601}"],
    ["ARABIC FOOTNOTE MARKER", "\u{0602}"],
    ["ARABIC SIGN SAFHA", "\u{0603}"],
    ["ARABIC SIGN SAMVAT", "\u{0604}"],
    ["ARABIC NUMBER MARK ABOVE", "\u{0605}"],
    ["ARABIC END OF AYAH", "\u{06DD}"],
    ["ARABIC POUND MARK ABOVE", "\u{0890}"],
    ["ARABIC PIASTRE MARK ABOVE", "\u{0891}"],
    ["ARABIC DISPUTED END OF AYAH", "\u{08E2}"],
  ];

  it("(g) allows exactly ZWNJ and the ten visible signs for Arabic", () => {
    expect([...FORMAT_ALLOWED.ar!].sort()).toEqual(
      ["\u{200C}", ...ARABIC_SIGNS.map(([, c]) => c)].sort()
    );
  });

  it.each(ARABIC_SIGNS)(
    "(g) passes a whole Arabic title with %s, and refuses it elsewhere",
    (_name, c) => {
      // "Paul writes to Titus" with the sign before Arabic-Indic 1:4, the
      // place these signs are written: before digits.
      const value = `بولس يكتب إلى تيطس ${c}١:٤`;
      expect(value.trim().normalize("NFC")).toBe(value);
      expect(titleProblems("ar", "Paul writes to Titus 1:4", value)).toEqual(
        []
      );
      for (const p of correct.filter((p) => p.tag !== "ar"))
        expect(titleProblems(p.tag, p.en, inside(p, c)), p.tag).toEqual([
          `format or control character ${codePoint(c)}`,
        ]);
    }
  );

  it("(g) names each refused character once, by code point", () => {
    expect(
      formatProblems("fr", "Héritiers\u{200B}de\u{200B}la\u{202E} grâce")
    ).toEqual([
      "format or control character U+200B",
      "format or control character U+202E",
    ]);
    expect(formatProblems("xx", "a")).toEqual([
      "no format allowance known for xx",
    ]);
  });

  it("(e)(f) start with an empty exception list", () => {
    expect(ALLOW_PUNCTUATION).toEqual({});
  });

  it("(e)(f) list single characters, each with a reason", () => {
    for (const set of [FULL_STOPS, QUOTATION_MARKS])
      for (const [mark, why] of Object.entries(set)) {
        expect([...mark], mark).toHaveLength(1);
        expect(why.length, mark).toBeGreaterThan(0);
      }
  });

  it("(e) catches every listed full stop at the end, and only at the end", () => {
    for (const stop of Object.keys(FULL_STOPS)) {
      expect(finalStopProblems("fr", `Tite ${stop}`), stop).toEqual([
        `final full stop ${JSON.stringify(stop)}`,
      ]);
      expect(finalStopProblems("fr", `Tite${stop} salue`), stop).toEqual([]);
    }
    // Abbreviation dots and verse references inside a title are not checked.
    expect(finalStopProblems("fr", "Paul salue Tite (TIT 1:1-4)")).toEqual([]);
    // Whitespace, format characters and closers after the stop do not hide it.
    for (const v of [
      "Tite (enfant. )",
      "Tite. \u202f»",
      "Tite.\u00a0)",
      "تيطس.\u200f",
      "Tite.\u200b",
      "Tite. ) »",
    ])
      expect(finalStopProblems("fr", v), JSON.stringify(v)).toEqual([
        'final full stop "."',
      ]);
    // A trailing vowel sign is part of the last letter, not noise.
    expect(finalStopProblems("hi", "तीतुस को")).toEqual([]);
    // A question is not a full stop.
    expect(finalStopProblems("fr", "Qui est sage ?")).toEqual([]);
    expect(finalStopProblems("fr", "")).toEqual([]);
  });

  it("(f) catches every listed quotation mark", () => {
    for (const mark of Object.keys(QUOTATION_MARKS))
      expect(quoteProblems("fr", `Tite ${mark}salue${mark}`), mark).toEqual([
        `quotation mark ${JSON.stringify(mark)}`,
      ]);
    // Each mark once, in the order it first appears.
    expect(quoteProblems("ru", "«Тит» и «Павел»")).toEqual([
      'quotation mark "«"',
      'quotation mark "»"',
    ]);
  });

  it("(f) passes an apostrophe inside a word", () => {
    expect(quoteProblems("fr", "L’héritage d’Israël aujourd'hui")).toEqual([]);
    expect(quoteProblems("sw", "Ng'ombe wa Abrahamu")).toEqual([]);
    // After a combining mark, still inside the word.
    expect(quoteProblems("hi", "अनुग्रहे’स")).toEqual([]);
    // At a word's edge it is a quotation mark.
    expect(quoteProblems("fr", "l’ Église")).toEqual(['quotation mark "’"']);
  });

  it("(e)(f) let a mark through only by a per-language entry", () => {
    const allow = { "।": "a test entry", "«": "a test entry" };
    expect(finalStopProblems("hi", "तीतुस।", allow)).toEqual([]);
    expect(finalStopProblems("hi", "तीतुस.", allow)).toEqual([
      'final full stop "."',
    ]);
    expect(quoteProblems("fr", "«Tite»", allow)).toEqual([
      'quotation mark "»"',
    ]);
    // The default is the language's own entry in ALLOW_PUNCTUATION: none.
    expect(finalStopProblems("hi", "तीतुस।")).toEqual(['final full stop "।"']);
  });
});
