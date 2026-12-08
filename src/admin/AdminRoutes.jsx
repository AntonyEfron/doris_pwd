import { Navigate, Route, Routes } from 'react-router-dom'
import './admin.css'
import AdminGuard from './AdminGuard'
import AdminLayout from './AdminLayout'
import AdminLogin from './pages/AdminLogin'
import Categories from './pages/Categories'
import Products from './pages/Products'
import ProductForm from './pages/ProductForm'

export default function AdminRoutes() {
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
          <Route path="*" element={<Navigate to="/admin/products" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
