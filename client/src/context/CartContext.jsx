import { createContext, useContext, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from './AuthContext'

const CartContext = createContext()
const guestKey = 'nest_guest_items_v3'

function readGuest() {
  try {
    const saved = JSON.parse(localStorage.getItem(guestKey))
    if (Array.isArray(saved?.items)) return saved
  } catch {
    // Storage may be unavailable in private browsing.
  }
  return { items: [] }
}

function saveGuest(items) {
  try {
    if (items.length) localStorage.setItem(guestKey, JSON.stringify({ items, mergeId: crypto.randomUUID() }))
    else localStorage.removeItem(guestKey)
  } catch {
    // Keep the current bag usable even when storage is unavailable.
  }
}

function fromServer(cart) {
  return cart.items.map(item => ({
    id: String(item.productId), title: item.title, finish: item.finish || '',
    price: item.price, qty: item.qty, stock: item.stock, images: [item.image]
  }))
}

export function CartProvider({ children }) {
  const { user, loading } = useAuth()
  const account = user?.id || user?._id
  // Older versions persisted contact details and unscoped account lines. Never import them.
  useEffect(() => {
    try { localStorage.removeItem('aurelia_cart_v2') } catch { /* storage disabled */ }
  }, [])
  if (loading) return null
  return <SessionCart key={account || 'guest'} account={account}>{children}</SessionCart>
}

function SessionCart({ account, children }) {
  const [items, setItems] = useState(() => account ? [] : readGuest().items)
  const [shippingAddress, setShippingAddress] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState(null)
  const [syncing, setSyncing] = useState(Boolean(account))
  const [syncError, setSyncError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!account) return
    let active = true
    async function sync() {
      const guest = readGuest()
      try {
        const response = guest.items.length
          ? await api.post('/cart/merge', {
            mergeId: guest.mergeId,
            items: guest.items.map(({ id, finish, qty }) => ({ productId: id, finish, qty }))
          })
          : await api.get('/cart')
        if (!active) return
        if (guest.items.length && readGuest().mergeId === guest.mergeId) saveGuest([])
        setItems(fromServer(response.data.cart))
        setSyncError('')
      } catch (error) {
        if (active) setSyncError(error.response?.data?.message || 'Could not sync your bag.')
      } finally {
        if (active) setSyncing(false)
      }
    }
    // React StrictMode replays setup before the first microtask.
    queueMicrotask(() => { if (active) sync() })
    return () => { active = false }
  }, [account, attempt])

  async function change(id, finish, qty, product) {
    if (syncing || syncError) {
      toast.error(syncError || 'Please wait for your bag to sync.')
      return false
    }
    const same = i => i.id === id && i.finish === finish
    const current = items.find(same)
    const nextQty = product ? (current?.qty || 0) + qty : qty
    const otherQty = items.filter(i => i.id === id && !same(i)).reduce((n, i) => n + i.qty, 0)
    if (nextQty && otherQty + nextQty > Math.min(50, product?.stock ?? current?.stock ?? 50)) {
      toast.error('Quantity exceeds available stock or the 50-unit limit.')
      return false
    }
    if (account) {
      try {
        const response = product
          ? await api.post('/cart/add', { productId: id, finish, qty })
          : nextQty ? await api.put('/cart/' + id, { qty, finish })
            : await api.delete('/cart/' + id, { params: { finish } })
        setItems(fromServer(response.data.cart))
        return true
      } catch (error) {
        toast.error(error.response?.data?.message || 'Bag update failed. Please try again.')
        return false
      }
    }
    const next = current
      ? items.map(i => same(i) ? { ...i, qty: nextQty } : i).filter(i => i.qty > 0)
      : [...items, {
        id, finish, qty, title: product.title || product.name, price: Number(product.price),
        stock: product.stock, brand: product.brand, category: product.category,
        images: product.images?.length ? product.images : [product.image]
      }]
    setItems(next)
    saveGuest(next)
    return true
  }

  const addToCart = (product, qty = 1, finish = product.model3d?.variants?.[0]?.name || '') =>
    change(String(product.id || product._id), finish, Number(qty), product)
  const updateQty = (id, qty, finish = '') => change(id, finish, qty)
  const removeFromCart = (id, finish = '') => change(id, finish, 0)
  // The order endpoint already clears the server bag.
  const clearCart = () => {
    setItems([])
    setShippingAddress(null)
    setPaymentMethod(null)
    if (!account) saveGuest([])
  }
  const retrySync = () => {
    setSyncing(true)
    setAttempt(n => n + 1)
  }
  return (
    <CartContext.Provider value={{
      cart: { items, shippingAddress, paymentMethod }, syncing, syncError, retrySync,
      addToCart, updateQty, removeFromCart, setShippingAddress, setPaymentMethod, clearCart
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
export default CartContext
