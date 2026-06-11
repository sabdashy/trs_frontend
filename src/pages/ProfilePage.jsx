/**
 * ProfilePage — self-service profile management.
 *
 * Endpoint:
 *   PUT /api/profile           → update name & email
 *   PUT /api/profile/password  → change password (verify current dulu)
 *
 * Setiap user (owner & finance) bisa akses untuk update profil sendiri.
 *
 * Konsep:
 *   - 2 form terpisah: Update Info & Change Password (separation of concerns)
 *   - Setelah update profile, refresh localStorage user data supaya UI sync
 *     (DashboardLayout header baca user.name dari localStorage)
 *   - Untuk simplicity, full window.location.reload() setelah update (jarang, OK)
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    updateProfile,
    changePassword,
} from "../services/profileService";
import { getCurrentUser } from "../utils/auth";
import { useToast } from "../components/ui/ToastProvider";

function ProfilePage() {
    const navigate = useNavigate();
    const toast = useToast();
    const currentUser = getCurrentUser();

    // ─── Update Profile Form ────────────────────────────────────────────
    const [profileForm, setProfileForm] = useState({
        name: currentUser?.name ?? "",
        email: currentUser?.email ?? "",
    });
    const [profileErrors, setProfileErrors] = useState({});
    const [submittingProfile, setSubmittingProfile] = useState(false);

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setSubmittingProfile(true);
        setProfileErrors({});
        try {
            const response = await updateProfile(profileForm);
            // Update localStorage user data supaya UI (header, dst) sync
            localStorage.setItem("user", JSON.stringify(response.data));
            toast.success("Profile berhasil di-update. Refreshing…");
            // Full reload supaya header & semua place yang baca user data ikut update
            setTimeout(() => window.location.reload(), 800);
        } catch (error) {
            console.log(error.response?.data);
            setProfileErrors(error.response?.data?.errors ?? {});
            toast.error(
                error.response?.data?.message ?? "Gagal update profile."
            );
        } finally {
            setSubmittingProfile(false);
        }
    };

    // ─── Change Password Form ───────────────────────────────────────────
    const [passwordForm, setPasswordForm] = useState({
        current_password: "",
        password: "",
        password_confirmation: "",
    });
    const [passwordErrors, setPasswordErrors] = useState({});
    const [submittingPassword, setSubmittingPassword] = useState(false);

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setSubmittingPassword(true);
        setPasswordErrors({});
        try {
            await changePassword(passwordForm);
            toast.success("Password berhasil diganti!");
            // Reset form supaya tidak ada password ter-leave di state
            setPasswordForm({
                current_password: "",
                password: "",
                password_confirmation: "",
            });
        } catch (error) {
            console.log(error.response?.data);
            setPasswordErrors(error.response?.data?.errors ?? {});
            toast.error(
                error.response?.data?.message ?? "Gagal ganti password."
            );
        } finally {
            setSubmittingPassword(false);
        }
    };

    // ─── RENDER ─────────────────────────────────────────────────────────
    return (
        <div className="max-w-3xl mx-auto">
            {/* HEADER */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold">My Profile</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Update info pribadi & ganti password
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>

            {/* ─── INFO READONLY (role badge) ─────────────────────── */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs uppercase tracking-wider text-gray-500">
                            Current Role
                        </p>
                        <p className="text-lg font-bold mt-1 capitalize">
                            {currentUser?.role ?? "—"}
                        </p>
                    </div>
                    <span
                        className={
                            "px-3 py-1 rounded-full text-xs font-medium border " +
                            (currentUser?.role === "owner"
                                ? "bg-purple-100 text-purple-800 border-purple-200"
                                : "bg-blue-100 text-blue-800 border-blue-200")
                        }
                    >
                        {currentUser?.role === "owner"
                            ? "👑 Owner"
                            : "💼 Finance"}
                    </span>
                </div>
                <p className="text-xs text-gray-400 mt-2 italic">
                    Role hanya bisa diubah oleh Owner via menu Users.
                </p>
            </div>

            {/* ─── UPDATE PROFILE FORM ────────────────────────────── */}
            <form
                onSubmit={handleUpdateProfile}
                className="bg-white p-6 rounded-2xl shadow space-y-5 mb-6"
            >
                <h2 className="text-lg font-semibold border-b pb-3">
                    Update Info
                </h2>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Nama <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={profileForm.name}
                        onChange={(e) =>
                            setProfileForm({
                                ...profileForm,
                                name: e.target.value,
                            })
                        }
                    />
                    {profileErrors.name && (
                        <p className="text-red-600 text-sm mt-1">
                            {profileErrors.name[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Email <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="email"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={profileForm.email}
                        onChange={(e) =>
                            setProfileForm({
                                ...profileForm,
                                email: e.target.value,
                            })
                        }
                    />
                    {profileErrors.email && (
                        <p className="text-red-600 text-sm mt-1">
                            {profileErrors.email[0]}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={submittingProfile}
                    className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    {submittingProfile ? "Saving…" : "Update Profile"}
                </button>
            </form>

            {/* ─── CHANGE PASSWORD FORM ────────────────────────────── */}
            <form
                onSubmit={handleChangePassword}
                className="bg-white p-6 rounded-2xl shadow space-y-5"
            >
                <h2 className="text-lg font-semibold border-b pb-3">
                    Ganti Password
                </h2>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Password Lama <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="password"
                        autoComplete="current-password"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={passwordForm.current_password}
                        onChange={(e) =>
                            setPasswordForm({
                                ...passwordForm,
                                current_password: e.target.value,
                            })
                        }
                    />
                    {passwordErrors.current_password && (
                        <p className="text-red-600 text-sm mt-1">
                            {passwordErrors.current_password[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Password Baru <span className="text-red-600">*</span>
                        <span className="text-gray-400 text-xs ml-1">
                            (min 6 karakter)
                        </span>
                    </label>
                    <input
                        type="password"
                        autoComplete="new-password"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={passwordForm.password}
                        onChange={(e) =>
                            setPasswordForm({
                                ...passwordForm,
                                password: e.target.value,
                            })
                        }
                    />
                    {passwordErrors.password && (
                        <p className="text-red-600 text-sm mt-1">
                            {passwordErrors.password[0]}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block mb-2 text-sm font-medium">
                        Konfirmasi Password Baru{" "}
                        <span className="text-red-600">*</span>
                    </label>
                    <input
                        type="password"
                        autoComplete="new-password"
                        className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                        value={passwordForm.password_confirmation}
                        onChange={(e) =>
                            setPasswordForm({
                                ...passwordForm,
                                password_confirmation: e.target.value,
                            })
                        }
                    />
                </div>

                <button
                    type="submit"
                    disabled={submittingPassword}
                    className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    {submittingPassword ? "Saving…" : "Ganti Password"}
                </button>
            </form>
        </div>
    );
}

export default ProfilePage;
