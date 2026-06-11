/**
 * LoginPage — entry point sebelum masuk dashboard.
 *
 * Design mengikuti tema PT TRS:
 *   - Logo + nama perusahaan di header card
 *   - Accent hijau (sama dengan dashboard & invoice)
 *   - Layout center-screen dengan card putih
 */

import { useState } from "react";
import { login } from "../services/authService";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/ui/ToastProvider";
import logo from "../assets/logo.png";

function LoginPage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await login({ email, password });
            localStorage.setItem("token", response.token);
            localStorage.setItem("user", JSON.stringify(response.user));
            toast.success("Login success!");
            navigate("/dashboard");
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Login gagal.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-white to-green-50 px-4">
            <div className="w-full max-w-md">
                {/* ─── HEADER: Logo + Company name ─────────────────── */}
                <div className="flex flex-col items-center mb-8">
                    <img
                        src={logo}
                        alt="PT TRS Logo"
                        className="w-20 h-20 object-contain mb-4"
                    />
                    <p className="text-xs uppercase tracking-widest text-gray-500 font-medium">
                        PT
                    </p>
                    <h1 className="text-2xl font-bold text-gray-900 text-center mt-1">
                        Trisena Rekainova Sinergi
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Finance System
                    </p>
                </div>

                {/* ─── LOGIN CARD ──────────────────────────────────── */}
                <form
                    onSubmit={handleLogin}
                    className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 space-y-5"
                >
                    <div className="border-b pb-3">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Sign In
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">
                            Masukkan email & password untuk akses dashboard
                        </p>
                    </div>

                    {/* EMAIL */}
                    <div>
                        <label className="block mb-2 text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input
                            type="email"
                            required
                            placeholder="email@example.com"
                            className="w-full border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    {/* PASSWORD */}
                    <div>
                        <label className="block mb-2 text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <input
                            type="password"
                            required
                            placeholder="••••••••"
                            autoComplete="current-password"
                            className="w-full border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    {/* SUBMIT */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                    >
                        {loading ? "Signing in…" : "Sign In"}
                    </button>
                </form>

                {/* ─── FOOTER ──────────────────────────────────────── */}
                <p className="text-center text-xs text-gray-400 mt-6">
                    © {new Date().getFullYear()} PT. Trisena Rekainova Sinergi.
                    Finance System v0.1
                </p>
            </div>
        </div>
    );
}

export default LoginPage;
