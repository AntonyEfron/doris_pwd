import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import BottomNav from './components/BottomNav'
import CartDrawer from './components/CartDrawer'
import SmoothScroll from './components/SmoothScroll'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Categories from './pages/Categories'
import Product from './pages/Product'
import Wishlist from './pages/Wishlist'
import Checkout from './pages/Checkout'
import TrackOrder from './pages/TrackOrder'
import InfoPage from './pages/InfoPage'
import { useStore } from './context/StoreContext'
import { AdminShellSkeleton } from './components/Skeletons'

const AdminRoutes = lazy(() => import('./admin/AdminRoutes'))

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function StorefrontShell() {
  const { toast } = useStore()
  return (
    <>
      <Header />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/shipping" element={<InfoPage page="shipping" />} />
          <Route path="/terms" element={<InfoPage page="terms" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <BottomNav />
      <CartDrawer />
      <div className={`toast ${toast ? 'show' : ''}`} role="status">{toast}</div>
    </>
  )
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <SmoothScroll />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminShellSkeleton />}>
              <AdminRoutes />
            </Suspense>
          }
        />
        <Route path="*" element={<StorefrontShell />} />
      </Routes>
    </>
  )
}
