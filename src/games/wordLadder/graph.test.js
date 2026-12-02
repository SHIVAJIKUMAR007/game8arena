import { describe, expect, it } from 'vitest'
import { bandOf, changedIndex, distance, distancesFrom, neighbours, shortestPath, stepsToward } from './graph'

describe('neighbours and changedIndex', () => {
  it('finds words one letter away', () => {
    expect(neighbours('cold')).toContain('cord')
    expect(neighbours('cold')).not.toContain('cold')
    expect(neighbours('cat')).toEqual(expect.arrayContaining(['bat', 'cot', 'can']))
    expect(neighbours('zzz')).toEqual([])
  })
  it('is symmetric', () => {
    for (const w of ['cat', 'cold', 'light', 'stone']) {
      for (const v of neighbours(w)) expect(neighbours(v), `${v} ~ ${w}`).toContain(w)
    }
  })
  it('only counts a single changed letter', () => {
    expect(changedIndex('cold', 'cord')).toBe(2)
    expect(changedIndex('cold', 'cold')).toBe(-1)
    expect(changedIndex('cold', 'card')).toBe(-1)
    expect(changedIndex('cold', 'cow')).toBe(-1)
    expect(changedIndex(null, 'cow')).toBe(-1)
  })
})

describe('breadth first search', () => {
  it('measures distance and builds a valid shortest path', () => {
    expect(distance('cold', 'cold')).toBe(0)
    expect(distance('cold', 'cord')).toBe(1)
    const path = shortestPath('cold', 'warm')
    expect(path[0]).toBe('cold')
    expect(path.at(-1)).toBe('warm')
    expect(path).toHaveLength(distance('cold', 'warm') + 1)
    path.slice(1).forEach((w, i) => expect(changedIndex(path[i], w)).toBeGreaterThanOrEqual(0))
  })
  it('is deterministic and gives the same distance both ways', () => {
    expect(shortestPath('cat', 'dog')).toEqual(shortestPath('cat', 'dog'))
    expect(distance('cat', 'dog')).toBe(distance('dog', 'cat'))
    expect(distancesFrom('cat').get('dog')).toBe(distance('cat', 'dog'))
  })
  it('returns null or -1 for words it does not know or cannot link', () => {
    expect(shortestPath('cat', 'zzz')).toBeNull()
    expect(distance('cat', 'zzz')).toBe(-1)
    expect(distancesFrom('zzz').size).toBe(0)
  })
  it('stepsToward only lists neighbours one step closer, everyday words first', () => {
    const steps = stepsToward('cat', 'dog')
    expect(steps.length).toBeGreaterThan(0)
    for (const w of steps) expect(distance(w, 'dog')).toBe(distance('cat', 'dog') - 1)
    const bands = steps.map(bandOf)
    expect(bands).toEqual([...bands].sort((a, b) => a - b))
    expect(stepsToward('dog', 'dog')).toEqual([])
  })
})
