// Run with: npm test  (tsx --test)
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mergeRow } from './client/live-rows'

const a = { id: 'a', name: 'Anna' }
const b = { id: 'b', name: 'Bo' }

describe('mergeRow', () => {
  it('legger til, bytter ut på samme plass og fjerner', () => {
    assert.deepEqual(mergeRow([a], { eventType: 'INSERT', new: b, old: {} }), [a, b])
    assert.deepEqual(mergeRow([a, b], { eventType: 'UPDATE', new: { id: 'a', name: 'Ada' }, old: { id: 'a' } }), [{ id: 'a', name: 'Ada' }, b])
    assert.deepEqual(mergeRow([a, b], { eventType: 'DELETE', new: {}, old: { id: 'a' } }), [b])
  })
  it('samme INSERT to ganger gir ikke dobbel rad', () => {
    assert.deepEqual(mergeRow([a], { eventType: 'INSERT', new: a, old: {} }), [a])
  })
  it('oppdatering av en ukjent rad tas med (INSERT kan ha gått tapt)', () => {
    assert.deepEqual(mergeRow([a], { eventType: 'UPDATE', new: b, old: { id: 'b' } }), [a, b])
  })
  it('DELETE fra en annen økt og tom rad endrer ingenting', () => {
    const rows = [a]
    assert.equal(mergeRow(rows, { eventType: 'DELETE', new: {}, old: { id: 'x' } }), rows)
    assert.equal(mergeRow(rows, { eventType: 'UPDATE', new: {}, old: {} }), rows)
  })
})
