import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'

import Footer from './components/Footer/Footer'
import Navbar from './components/Navbar/Navbar'
import PaperGrainOverlay from './archive/PaperGrainOverlay'
import AdminRoute from './routes/AdminRoute'
import ProtectedRoute from './routes/ProtectedRoute'

// Primary NEST — Curved 3D Product Archive experience
const NovoraArchiveApp = lazy(() => import('./archive/NovoraArchiveApp'))
const Home = lazy(() => import('./pages/Home/Home'))

const Products = lazy(() => import('./pages/Products/Products'))
const ProductDetails = lazy(() => import('./pages/ProductDetails/ProductDetails'))
const SearchResults = lazy(() => import('./pages/SearchResults/SearchResults'))
const Cart = lazy(() => import('./pages/Cart/Cart'))
const Checkout = lazy(() => import('./pages/Checkout/Checkout'))
const Orders = lazy(() => import('./pages/Orders/Orders'))
const OrderTracking = lazy(() => import('./pages/Orders/OrderTracking'))
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'))
const Wishlist = lazy(() => import('./pages/Wishlist/Wishlist'))
const Profile = lazy(() => import('./pages/Profile/Profile'))
const ProfileOrders = lazy(() => import('./pages/Profile/ProfileOrders'))
const ProfileSecurity = lazy(() => import('./pages/Profile/ProfileSecurity'))
const ProfileAddresses = lazy(() => import('./pages/Profile/ProfileAddresses'))
const ProfilePayments = lazy(() => import('./pages/Profile/ProfilePayments'))
const Categories = lazy(() => import('./pages/Categories/Categories'))
const Category = lazy(() => import('./pages/Category/Category'))
const Login = lazy(() => import('./pages/Auth/Login'))
const Register = lazy(() => import('./pages/Auth/Register'))
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword'))
const About = lazy(() => import('./pages/About/About'))
const Help = lazy(() => import('./pages/Help/Help'))
const CustomerService = lazy(() => import('./pages/CustomerService/CustomerService'))
const Returns = lazy(() => import('./pages/Returns/Returns'))
const Shipping = lazy(() => import('./pages/Shipping/Shipping'))
const Company = lazy(() => import('./pages/Company/Company'))
const Careers = lazy(() => import('./pages/Careers/Careers'))
const Press = lazy(() => import('./pages/Press/Press'))
const NotFound = lazy(() => import('./pages/NotFound/NotFound'))

// Admin routes split into separate chunks
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const Admin3DAssets = lazy(() => import('./pages/admin/Admin3DAssets'))
const AddProduct = lazy(() => import('./pages/admin/AddProduct'))
const EditProduct = lazy(() => import('./pages/admin/EditProduct'))

function RouteSkeleton() {
  return (
    <div className="container route-fallback" aria-busy="true" aria-label="Loading page">
      <div className="skeleton" style={{ height: 36, width: '36%' }} />
      <div className="skeleton" style={{ height: 280, width: '100%' }} />
    </div>
  )
}

export default function App() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef(null)
  const isShowroomHome = location.pathname === '/'
  const isAdminRoute = location.pathname.startsWith('/admin') && location.pathname !== '/admin/login'
  const hideChrome = isShowroomHome || isAdminRoute

  useLayoutEffect(() => {
    const from = previousPath.current
    previousPath.current = location.pathname

    // Leave anchors and Back/Forward to the browser. A fresh router can also
    // mount after login, so its initial POP is not a history traversal.
    if (location.hash || (from && navigationType === 'POP')) return
    // Archive sheets and inline filters change the URL within the same page.
    if (from === location.pathname && (isShowroomHome || location.state?.preserveScroll)) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location, navigationType, isShowroomHome])

  // Remove pre-boot paper splash immediately on non-archive routes
  useEffect(() => {
    if (!isShowroomHome) {
      const bootEl = document.getElementById('nest-boot') || document.getElementById('novora-boot')
      if (bootEl) {
        bootEl.style.pointerEvents = 'none'
        bootEl.style.opacity = '0'
        setTimeout(() => bootEl.remove(), 180)
      }
    }
  }, [isShowroomHome])

  return (
    <div className="app-shell">
      <PaperGrainOverlay />
      {!hideChrome && <Navbar />}

      <main id="main-content" className="app-main">
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<NovoraArchiveApp />} />
            <Route path="/classic" element={<Home />} />
            <Route path="/concept-lab" element={<Navigate to="/" replace />} />
            <Route path="/products" element={<Products />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />

            <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
            <Route path="/orders/track/:id" element={<ProtectedRoute><OrderTracking /></ProtectedRoute>} />

            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/profile/orders" element={<ProtectedRoute><ProfileOrders /></ProtectedRoute>} />
            <Route path="/profile/security" element={<ProtectedRoute><ProfileSecurity /></ProtectedRoute>} />
            <Route path="/profile/addresses" element={<ProtectedRoute><ProfileAddresses /></ProtectedRoute>} />
            <Route path="/profile/payments" element={<ProtectedRoute><ProfilePayments /></ProtectedRoute>} />

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminRoute><Dashboard /></AdminRoute>} />
            <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
            <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
            <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
            <Route path="/admin/3d-assets" element={<AdminRoute><Admin3DAssets /></AdminRoute>} />
            <Route path="/admin/add-product" element={<AdminRoute><AddProduct /></AdminRoute>} />
            <Route path="/admin/edit-product/:id" element={<AdminRoute><EditProduct /></AdminRoute>} />

            <Route path="/categories" element={<Categories />} />
            <Route path="/category/:name" element={<Category />} />
            <Route path="/today-deals" element={<Products />} />
            <Route path="/best-sellers" element={<Products />} />

            <Route path="/about" element={<About />} />
            <Route path="/help" element={<Help />} />
            <Route path="/customer-service" element={<CustomerService />} />
            <Route path="/returns" element={<Returns />} />
            <Route path="/shipping" element={<Shipping />} />
            <Route path="/company" element={<Company />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/press" element={<Press />} />

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!hideChrome && <Footer />}
    </div>
  )
}
