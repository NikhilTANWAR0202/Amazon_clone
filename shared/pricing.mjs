export const freeShippingThreshold = 999
export const flatShippingFee = 49
export const gstPercent = 18

// Quotes and final orders use the same rounding. Only pass database prices on the server.
export function priceItems(items) {
  const subtotal = Math.round(items.reduce((sum, item) =>
    sum + Number(item.price) * (item.quantity ?? item.qty ?? 1), 0) * 100)
  const gst = Math.round(subtotal * gstPercent / 100)
  const shippingCost = !items.length || subtotal >= freeShippingThreshold * 100 ? 0 : flatShippingFee
  return {
    subtotal: subtotal / 100, gst: gst / 100, shippingCost, discount: 0,
    total: (subtotal + gst + shippingCost * 100) / 100
  }
}
