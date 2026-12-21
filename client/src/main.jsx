import React from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ProductProvider } from './context/ProductContext'
import { WishlistProvider } from './context/WishlistContext'
import './styles/fonts.css'
import './styles/global.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <ProductProvider>
        <CartProvider>
          <WishlistProvider>
            <BrowserRouter>
              <App />
              <Toaster
                position="bottom-left"
                toastOptions={{
                  duration: 2800,
                  style: {
                    background: '#F3F0EA',
                    color: '#141414',
                    border: '1px solid #1F3FB0',
                    borderRadius: '2px',
                    fontFamily: '"Inter Tight", system-ui, sans-serif',
                    fontSize: '13px',
                    letterSpacing: '0.02em',
                    boxShadow: '0 14px 32px -14px rgba(20, 16, 10, 0.25)'
                  }
                }}
              />
            </BrowserRouter>
          </WishlistProvider>
        </CartProvider>
      </ProductProvider>
    </AuthProvider>
  </React.StrictMode>
)
