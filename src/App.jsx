import { BrowserRouter, Route, Routes } from "react-router-dom"
import { ToastProvider } from "./components/ui/ToastProvider"
import { ConfirmProvider } from "./components/ui/ConfirmProvider"
import LoginPage from "./pages/LoginPage"
import DashboardPage from "./pages/DashboardPage"
import DashboardLayout from "./layouts/DashboardLayout"
import ProtectedRoute from "./routes/ProtectedRoute"
import ProductPage from "./pages/ProductPage"
import ProductCreatePage from "./pages/ProductCreatePage"
import ProductEditPage from "./pages/ProductEditPage"
import ProductTypePage from "./pages/ProductTypePage"
import ProductTypeCreatePage from "./pages/ProductTypeCreatePage"
import ProductTypeEditPage from "./pages/ProductTypeEditPage"
import UserPage from "./pages/UserPage"
import UserCreatePage from "./pages/UserCreatePage"
import UserEditPage from "./pages/UserEditPage"
import TransactionPage from "./pages/TransactionPage"
import TransactionCreatePage from "./pages/TransactionCreatePage"
import TransactionEditPage from "./pages/TransactionEditPage"
import TransactionDetailPage from "./pages/TransactionDetailPage"
import FinancialReportPage from "./pages/FinancialReportPage"
import HistoryPage from "./pages/HistoryPage"
import CustomerPage from "./pages/CustomerPage"
import CustomerCreatePage from "./pages/CustomerCreatePage"
import CustomerEditPage from "./pages/CustomerEditPage"
import ActivityLogPage from "./pages/ActivityLogPage"
import ProfilePage from "./pages/ProfilePage"
import ExpeditionPage from "./pages/ExpeditionPage"
import ExpeditionCreatePage from "./pages/ExpeditionCreatePage"
import ExpeditionEditPage from "./pages/ExpeditionEditPage"

function App() {
  return (
    // Provider order matters secara konsep, tapi di sini tidak ada saling-depend.
    // ToastProvider di luar supaya seluruh app (termasuk ConfirmModal jika nanti
    // butuh trigger toast dari modal) bisa pakai toast.
    <ToastProvider>
      <ConfirmProvider>
        <BrowserRouter>
          <Routes>
        <Route path="/" element={<LoginPage/>} />
        <Route path="/dashboard" 
          element={
            <ProtectedRoute>
              <DashboardLayout/>
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage/>} />

          {/* USER MANAGEMENT — owner only (direct URL access juga di-block) */}
          <Route path="users" element={
            <ProtectedRoute requireRole="owner"><UserPage /></ProtectedRoute>
          } />
          <Route path="users/create" element={
            <ProtectedRoute requireRole="owner"><UserCreatePage /></ProtectedRoute>
          } />
          <Route path="users/edit/:id" element={
            <ProtectedRoute requireRole="owner"><UserEditPage /></ProtectedRoute>
          } />

          {/* PRODUCT TYPE — view boleh semua, create/edit owner only */}
          <Route path="product-types" element={<ProductTypePage />} />
          <Route path="product-types/create" element={
            <ProtectedRoute requireRole="owner"><ProductTypeCreatePage /></ProtectedRoute>
          } />
          <Route path="product-types/edit/:id" element={
            <ProtectedRoute requireRole="owner"><ProductTypeEditPage /></ProtectedRoute>
          } />

          {/* PRODUCT — view boleh semua, create/edit owner only */}
          <Route path="products" element={<ProductPage/>} />
          <Route path="products/create" element={
            <ProtectedRoute requireRole="owner"><ProductCreatePage /></ProtectedRoute>
          } />
          <Route path="products/edit/:id" element={
            <ProtectedRoute requireRole="owner"><ProductEditPage /></ProtectedRoute>
          } />
          <Route path="transactions" element={<TransactionPage/>} />
          <Route path="transactions/create" element={<TransactionCreatePage/>} />
          <Route path="transactions/edit/:id" element={<TransactionEditPage/>} />
          <Route path="transactions/:id" element={<TransactionDetailPage/>} />
          <Route path="financial-report" element={<FinancialReportPage/>} />
          <Route path="history" element={<HistoryPage/>} />
          <Route path="customers" element={<CustomerPage/>} />
          <Route path="customers/create" element={<CustomerCreatePage/>} />
          <Route path="customers/edit/:id" element={<CustomerEditPage/>} />

          {/* ACTIVITY LOG — owner only (sensitive audit trail) */}
          <Route path="activity-log" element={
            <ProtectedRoute requireRole="owner"><ActivityLogPage /></ProtectedRoute>
          } />

          {/* PROFILE — self-service, semua role bisa */}
          <Route path="profile" element={<ProfilePage />} />

          {/* EXPEDITION — view boleh semua, create/edit owner only */}
          <Route path="expeditions" element={<ExpeditionPage />} />
          <Route path="expeditions/create" element={
            <ProtectedRoute requireRole="owner"><ExpeditionCreatePage /></ProtectedRoute>
          } />
          <Route path="expeditions/edit/:id" element={
            <ProtectedRoute requireRole="owner"><ExpeditionEditPage /></ProtectedRoute>
          } />
        </Route>
          </Routes>
        </BrowserRouter>
      </ConfirmProvider>
    </ToastProvider>
  )
}

export default App