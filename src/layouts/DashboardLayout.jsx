import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { logout } from "../services/authService";
import logo from "../assets/logo.png";

const menuItems = [
    { to: "/dashboard", label: "Dashboard", end: true },
    { to: "/dashboard/transactions", label: "Transactions" },
    { to: "/dashboard/history", label: "Riwayat" },
    { to: "/dashboard/financial-report", label: "Financial Report" },
    { to: "/dashboard/customers", label: "Customers" },
    { to: "/dashboard/products", label: "Products" },
    { to: "/dashboard/product-types", label: "Product Types" },
    { to: "/dashboard/expeditions", label: "Ekspedisi" },
    { to: "/dashboard/users", label: "Users", roles: ["owner"] },
    { to: "/dashboard/activity-log", label: "Activity Log", roles: ["owner"] },
];

const pageTitleByPath = (pathname) => {
    if (pathname === "/dashboard") return "Dashboard";
    if (pathname.startsWith("/dashboard/transactions")) return "Transactions";
    if (pathname.startsWith("/dashboard/history")) return "Riwayat";
    if (pathname.startsWith("/dashboard/financial-report")) return "Financial Report";
    if (pathname.startsWith("/dashboard/customers")) return "Customers";
    if (pathname.startsWith("/dashboard/products")) return "Products";
    if (pathname.startsWith("/dashboard/product-types")) return "Product Types";
    if (pathname.startsWith("/dashboard/expeditions")) return "Ekspedisi";
    if (pathname.startsWith("/dashboard/users")) return "Users";
    if (pathname.startsWith("/dashboard/activity-log")) return "Activity Log";
    if (pathname.startsWith("/dashboard/profile")) return "My Profile";
    return "Dashboard";
};

function DashboardLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem("user") || "null");

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.log(error);
        }
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

    const visibleMenu = menuItems.filter(
        (item) => !item.roles || item.roles.includes(user?.role)
    );

    return (
        <div className="min-h-screen flex bg-gray-100">
            {/* SIDEBAR */}
            <aside className="w-60 bg-gray-900 text-gray-100 flex flex-col">
                <div className="px-5 py-6 border-b border-gray-800 flex items-center gap-3">
                    {/* Logo PT TRS — white bg + padding kecil supaya kontras
                        dengan sidebar gelap (kalau logo dark dominan) */}
                    <img
                        src={logo}
                        alt="PT TRS Logo"
                        className="w-11 h-11 object-contain bg-white rounded-lg p-1 shadow-sm flex-shrink-0"
                    />
                    <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-widest text-gray-400">
                            PT
                        </p>
                        <h1 className="text-sm font-semibold leading-tight mt-0.5">
                            Trisena Rekainova
                            <br />
                            Sinergi
                        </h1>
                    </div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1">
                    {visibleMenu.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) =>
                                "block px-4 py-2.5 rounded-lg text-sm transition " +
                                (isActive
                                    ? "bg-white text-gray-900 font-medium"
                                    : "text-gray-300 hover:bg-gray-800 hover:text-white")
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="px-6 py-4 border-t border-gray-800 text-xs text-gray-500">
                    Finance System v0.1
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* NAVBAR */}
                <header className="bg-white border-b px-8 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-gray-900">
                        {pageTitleByPath(location.pathname)}
                    </h2>
                    <div className="flex items-center gap-4">
                        {/* User info clickable → ke Profile page */}
                        <NavLink
                            to="/dashboard/profile"
                            className="text-right leading-tight hover:bg-gray-50 px-2 py-1 rounded-lg transition"
                            title="My Profile"
                        >
                            <p className="text-sm font-medium text-gray-900">
                                {user?.name}
                            </p>
                            <p className="text-xs text-gray-500 capitalize">
                                {user?.role}
                            </p>
                        </NavLink>
                        <button
                            onClick={handleLogout}
                            className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <main className="flex-1 p-8 overflow-x-hidden">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default DashboardLayout;
