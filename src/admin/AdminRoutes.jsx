import { Navigate, Route, Routes } from 'react-router-dom'
import './admin.css'
import AdminGuard from './AdminGuard'
import AdminLayout from './AdminLayout'
import AdminLogin from './pages/AdminLogin'
import Categories from './pages/Categories'
import Products from './pages/Products'
import ProductForm from './pages/ProductForm'
import Orders from './pages/Orders'
import Giveaways from './pages/Giveaways'
import CounterGiveaway from './pages/CounterGiveaway'
import Coupons from './pages/Coupons'
import { usePageMeta } from '../utils/seo'

export default function AdminRoutes() {
  usePageMeta({
    title: 'Admin — Doris',
    description: 'Doris storefront administration.',
    path: '/admin',
    noindex: true,
  })
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/products" replace />} />
          <Route path="categories" element={<Categories />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="orders" element={<Orders />} />
          <Route path="giveaways" element={<Giveaways />} />
          <Route path="counter" element={<CounterGiveaway />} />
          <Route path="coupons" element={<Coupons />} />
          <Route path="*" element={<Navigate to="/admin/products" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
