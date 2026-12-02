import { describe, expect, it } from 'vitest'
import { FOUR_LETTER, THREE_LETTER } from './words'
import { LENGTHS, bandOf, bandsOfLength, distancesFrom, isWord, wordsOfLength } from './graph'

const BLOCKED = ['ass', 'sex', 'tit', 'hag', 'fag', 'gay', 'hoe', 'bum', 'butt', 'crap', 'hell', 'damn', 'slut', 'rape', 'dope', 'pimp', 'shit', 'piss', 'dick', 'cock', 'porn', 'nude']

describe.each([[3, THREE_LETTER, 200], [4, FOUR_LETTER, 500]])('%i letter word lists', (n, bands, min) => {
  const all = bands.flat()
  it('has three bands of well formed lowercase words', () => {
    expect(bands).toHaveLength(3)
    for (const band of bands) {
      expect(band.length).toBeGreaterThan(20)
      for (const w of band) expect(w, w).toMatch(new RegExp(`^[a-z]{${n}}$`))
    }
  })
  it('has no duplicates, inside a band or across bands', () => {
    expect(new Set(all).size).toBe(all.length)
  })
  it(`is big enough (${min}+ words)`, () => expect(all.length).toBeGreaterThanOrEqual(min))
  it('leaves out crude words', () => {
    for (const w of BLOCKED) expect(all, w).not.toContain(w)
  })
})

describe('the word graph', () => {
  it('has words of every length the game uses', () => {
    expect(LENGTHS).toEqual([3, 4, 5])
    for (const n of LENGTHS) {
      expect(wordsOfLength(n).length).toBeGreaterThan(200)
      expect(bandsOfLength(n)).toHaveLength(3)
      for (const band of bandsOfLength(n)) expect(band.length).toBeGreaterThan(20)
    }
  })
  it('classifies words by band and rejects non-words', () => {
    expect(bandOf('cat')).toBe(1)
    expect(bandOf('CAT ')).toBe(1)
    expect(isWord('cord')).toBe(true)
    expect(isWord('zzzz')).toBe(false)
    expect(isWord('')).toBe(false)
    expect(isWord(undefined)).toBe(false)
  })
  it('keeps most words in one connected component per length', () => {
    for (const n of LENGTHS) {
      const all = wordsOfLength(n)
      const seen = new Set()
      let biggest = 0
      for (const w of all) {
        if (seen.has(w)) continue
        const comp = [...distancesFrom(w).keys()]
        comp.forEach(c => seen.add(c))
        biggest = Math.max(biggest, comp.length)
      }
      expect(biggest / all.length, `length ${n}`).toBeGreaterThan(n === 5 ? 0.5 : 0.85)
    }
  })
})
