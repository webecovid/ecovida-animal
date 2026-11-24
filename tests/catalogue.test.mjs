import assert from 'node:assert/strict'
import test from 'node:test'
import { ageGroup, isNone, list, norm } from '../src/catalogueLogic.ts'

test('clasifica edades del catálogo en semanas, meses y años', () => {
  for (const [age, expected] of [
    ['11,5 meses', 'bebe'], ['52 semanas', 'joven'], ['1 año', 'joven'],
    ['4 años', 'adulto'], ['8 años', 'mayor'], ['Desconocida', ''], ['-2 años', ''],
  ]) {
    assert.equal(ageGroup(age), expected, age)
  }
})

test('normaliza nombres y tamaños para buscar con o sin tildes', () => {
  assert.equal(norm('  Ágata '), 'agata')
  assert.equal(norm('Pequeño'), 'pequeno')
})

test('interpreta etiquetas y distingue la ausencia de cuidados', () => {
  assert.deepEqual(list('Juguetón, , tranquilo '), ['Juguetón', 'tranquilo'])
  assert.equal(isNone(' Ninguna. '), true)
  assert.equal(isNone('No tolera el pollo'), false)
})
