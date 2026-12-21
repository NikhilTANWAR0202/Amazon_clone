import { createContext, useContext, useEffect, useReducer } from 'react'
import api from '../services/api'
import { useAuth } from './AuthContext'

const CartContext = createContext()
const LOCAL_KEY = 'aurelia_cart_v2'

const initialState = {
  items: [],
  shippingAddress: null,
  paymentMethod: null
}

function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const existing = state.items.find((i) => String(i.id) === String(action.payload.id))
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            String(i.id) === String(action.payload.id)
              ? { ...i, qty: Math.min(50, i.qty + action.payload.qty) }
              : i
          )
        }
      }
      return { ...state, items: [...state.items, action.payload] }
    }
    case 'REMOVE':
      return { ...state, items: state.items.filter((i) => String(i.id) !== String(action.payload)) }
    case 'UPDATE_QTY':
      return {
        ...state,
        items: state.items
          .map((i) => (String(i.id) === String(action.payload.id) ? { ...i, qty: action.payload.qty } : i))
          .filter((i) => i.qty > 0)
      }
    case 'SET_ADDRESS':
      return { ...state, shippingAddress: action.payload }
    case 'SET_PAYMENT_METHOD':
      return { ...state, paymentMethod: action.payload }
    case 'CLEAR':
      return { ...state, items: [] }
    case 'REPLACE':
      return action.payload
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth()

  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    try {
      const raw = localStorage.getItem(LOCAL_KEY)
      return raw ? JSON.parse(raw) : init
    } catch {
      return init
    }
  })

  const transformBackendCart = (backendCart) => ({
    items: (backendCart?.items || []).map((item) => ({
      id: String(item.productId),
      title: item.title,
      brand: item.brand || '',
      category: item.category || '',
      price: Number(item.price || 0),
      images: item.image ? [item.image] : [],
      qty: Number(item.qty || 1),
      stock: Number(item.stock ?? 99),
      product: { _id: String(item.productId), id: String(item.productId), title: item.title, price: item.price }
    }))
  })

  useEffect(() => {
    if (!user) return
    let cancelled = false

    const syncCart = async () => {
      try {
        const res = await api.get('/cart')
        if (cancelled) return
        const backendCart = res.data.cart || { items: [] }
        if (backendCart.items.length === 0 && state.items.length > 0) {
          for (const item of state.items) {
            await api.post('/cart/add', { productId: item.id, qty: item.qty }).catch(() => null)
          }
          const saved = await api.get('/cart')
          if (!cancelled) {
            dispatch({ type: 'REPLACE', payload: { ...state, ...transformBackendCart(saved.data.cart) } })
          }
        } else {
          dispatch({ type: 'REPLACE', payload: { ...state, ...transformBackendCart(backendCart) } })
        }
      } catch {
        // fallback to local cart when offline
      }
    }

    syncCart()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
    } catch {
      // ignore storage errors
    }
  }, [state])

  const addToCart = async (product, qty = 1) => {
    const id = String(product.id || product._id)
    const imgs = Array.isArray(product.images) && product.images.length
      ? product.images
      : product.image
      ? [product.image]
      : []
    dispatch({
      type: 'ADD',
      payload: {
        id,
        product,
        title: product.title || product.name,
        brand: product.brand || '',
        category: product.category || '',
        price: Number(product.price || 0),
        images: imgs,
        model3d: product.model3d || null,
        stock: Number(product.stock ?? 99),
        qty
      }
    })
    if (user) {
      try {
        await api.post('/cart/add', { productId: id, qty })
      } catch (error) {
        console.error('Backend cart add failed', error)
      }
    }
  }

  const removeFromCart = async (id) => {
    dispatch({ type: 'REMOVE', payload: id })
    if (user) {
      try {
        await api.delete(`/cart/${id}`)
      } catch (error) {
        console.error('Backend cart remove failed', error)
      }
    }
  }

  const updateQty = async (id, qty) => {
    dispatch({ type: 'UPDATE_QTY', payload: { id, qty } })
    if (user) {
      try {
        await api.put(`/cart/${id}`, { qty })
      } catch (error) {
        console.error('Backend cart update failed', error)
      }
    }
  }

  const setShippingAddress = (address) => dispatch({ type: 'SET_ADDRESS', payload: address })
  const setPaymentMethod = (paymentMethod) => dispatch({ type: 'SET_PAYMENT_METHOD', payload: paymentMethod })

  const clearCart = async () => {
    dispatch({ type: 'CLEAR' })
    if (user) {
      try {
        await api.delete('/cart')
      } catch (error) {
        console.error('Backend cart clear failed', error)
      }
    }
  }

  return (
    <CartContext.Provider
      value={{
        cart: state,
        addToCart,
        removeFromCart,
        updateQty,
        setShippingAddress,
        setPaymentMethod,
        clearCart
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
export default CartContext
