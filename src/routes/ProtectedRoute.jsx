/**
 * ProtectedRoute — wrapper untuk route yang butuh login + optional role check.
 *
 * Props:
 *   - children: konten yang di-render kalau access granted
 *   - requireRole: optional, kalau di-set hanya role itu yang boleh akses
 *
 * Cara pakai:
 *   <ProtectedRoute>...</ProtectedRoute>                       — perlu login
 *   <ProtectedRoute requireRole="owner">...</ProtectedRoute>   — perlu login + owner
 *
 * Kalau token tidak ada → redirect ke /
 * Kalau role tidak match → redirect ke /dashboard (back ke home dashboard)
 */

import { Navigate } from "react-router-dom";
import { getCurrentUser } from "../utils/auth";

function ProtectedRoute({ children, requireRole }) {
    const token = localStorage.getItem("token");

    // Cek 1: harus login
    if (!token) {
        return <Navigate to="/" />;
    }

    // Cek 2: kalau ada requireRole, validate
    if (requireRole) {
        const user = getCurrentUser();
        if (user?.role !== requireRole) {
            // Bukan role yang sesuai — redirect ke home dashboard
            return <Navigate to="/dashboard" />;
        }
    }

    return children;
}

export default ProtectedRoute;
