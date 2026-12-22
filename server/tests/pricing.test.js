import { test } from 'node:test'
import assert from 'node:assert/strict'
import { priceItems } from '../../shared/pricing.mjs'

test('drawer, checkout and order quote include shipping and rounded GST', () => {
  const expected = { subtotal: 349, gst: 62.82, shippingCost: 49, discount: 0, total: 460.82 }
  assert.deepEqual(priceItems([{ price: 349, qty: 1 }]), expected)
  assert.deepEqual(priceItems([{ price: 349, quantity: 1 }]), expected)
  assert.equal(priceItems([]).total, 0)
  assert.equal(priceItems([{ price: 998.99 }]).total, 1227.81)
  assert.equal(priceItems([{ price: 333, qty: 3 }]).total, 1178.82)
  assert.equal(priceItems([{ price: 349, quantity: 3 }]).total, 1235.46)
})
