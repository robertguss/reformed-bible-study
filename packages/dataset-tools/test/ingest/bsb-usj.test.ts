import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "@effect/vitest"
import { Effect } from "effect"
import { parseUsj } from "../../src/ingest/bsb-usj.ts"

const fixture = (name: string) =>
  readFileSync(join(import.meta.dirname, "../fixtures/bible-text", name), "utf8")

const verseText =
  (verses: ReadonlyArray<{ chapter: number; verse: number; text: string }>) =>
  (chapter: number, verse: number) =>
    verses.find((v) => v.chapter === chapter && v.verse === verse)?.text

describe("BSB USJ parser", () => {
  it.effect("reads Romans 8:28 as the publisher prints it", () =>
    Effect.gen(function* () {
      const book = yield* parseUsj(fixture("bsb-ROM-excerpt.usj"))
      expect(book.code).toBe("ROM")
      expect(verseText(book.verses)(8, 28)).toBe(
        "And we know that God works all things together for the good of those who love Him, who are called according to His purpose.",
      )
    }),
  )

  it.effect("keeps section headings and leaves parallel-passage lines out of the text", () =>
    Effect.gen(function* () {
      const book = yield* parseUsj(fixture("bsb-ROM-excerpt.usj"))
      expect(book.headings).toContainEqual({
        chapter: 8,
        beforeVerse: 28,
        text: "God Works in All Things",
      })
      expect(verseText(book.verses)(8, 27)).toBe(
        "And He who searches our hearts knows the mind of the Spirit, because the Spirit intercedes for the saints according to the will of God.",
      )
    }),
  )

  it.effect("keeps a numbered psalm title in verse 1 and drops footnotes", () =>
    Effect.gen(function* () {
      const book = yield* parseUsj(fixture("bsb-PSA-3.usj"))
      const text = verseText(book.verses)
      expect(text(3, 1)).toBe(
        "A Psalm of David, when he fled from his son Absalom. O LORD, how my foes have increased! How many rise up against me!",
      )
      expect(text(3, 2)).toBe("Many say of me, “God will not deliver him.” Selah")
    }),
  )

  it.effect("records where the psalm title, a blank line and each poetry line start", () =>
    Effect.gen(function* () {
      const book = yield* parseUsj(fixture("bsb-PSA-3.usj"))
      expect(book.blocks.slice(0, 7)).toEqual([
        { chapter: 3, verse: 1, at: 0, style: "d" },
        { chapter: 3, verse: 1, at: 53, style: "b" },
        { chapter: 3, verse: 1, at: 53, style: "q1" },
        { chapter: 3, verse: 1, at: 89, style: "q2" },
        { chapter: 3, verse: 2, at: 0, style: "q1" },
        { chapter: 3, verse: 2, at: 16, style: "q2" },
        { chapter: 3, verse: 2, at: 44, style: "qr" },
      ])
      expect(verseText(book.verses)(3, 1)?.slice(53, 60)).toBe("O LORD,")
    }),
  )

  it.effect("closes up the space the publisher leaves before punctuation", () =>
    Effect.gen(function* () {
      const book = yield* parseUsj(
        JSON.stringify({
          type: "USJ",
          content: [
            { type: "book", code: "1CO" },
            { type: "chapter", number: "3" },
            {
              type: "para",
              marker: "p",
              content: [
                { type: "verse", number: "5" },
                "as the Lord has assigned to each ",
                { type: "char", marker: "add", content: ["his role "] },
                ". ",
              ],
            },
            {
              type: "para",
              marker: "lf",
              content: [{ type: "verse", number: "6" }, "I planted"],
            },
          ],
        }),
      )
      expect(verseText(book.verses)(3, 5)).toBe("as the Lord has assigned to each his role.")
      expect(book.blocks).toEqual([
        { chapter: 3, verse: 5, at: 0, style: "p" },
        { chapter: 3, verse: 6, at: 0, style: "lf" },
      ])
    }),
  )
})
