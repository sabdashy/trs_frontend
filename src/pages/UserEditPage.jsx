import {useEffect,useState} from "react";
import {useNavigate,useParams} from "react-router-dom";
import {getUserById,updateUser} from "../services/userService";
import { useToast } from "../components/ui/ToastProvider";

function UserEditPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        role: "",
    });
    useEffect(() => {
        fetchUser();
    }, []);
    const fetchUser = async () => {
        try {
            const response = await getUserById(id);
            setForm({
                name: response.data.name,
                email: response.data.email,
                password: "",
                role: response.data.role,
            });
        } catch (error) {
            console.log(error);
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await updateUser(id, form);
            toast.success("User updated!");
            navigate("/dashboard/users");
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal update user.");
        }
    };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Edit User</h1>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard/users")}
                    className="text-gray-600 hover:text-black"
                >
                    ← Back
                </button>
            </div>
            <form
                onSubmit={handleSubmit}
                className="bg-white p-6 rounded-2xl shadow max-w-xl"
            >

                {/* NAME */}
                <div className="mb-4">
                    <label className="block mb-2">
                        Name
                    </label>
                    <input
                        type="text"
                        className="w-full border rounded-lg px-4 py-3"
                        value={form.name}
                        onChange={(e) => setForm({
                            ...form,
                            name: e.target.value
                        })}
                    />
                </div>

                {/* EMAIL */}
                <div className="mb-4">
                    <label className="block mb-2">
                        Email
                    </label>
                    <input
                        type="email"
                        className="w-full border rounded-lg px-4 py-3"
                        value={form.email}
                        onChange={(e) => setForm({
                            ...form,
                            email: e.target.value
                        })}
                    />
                </div>

                {/* PASSWORD */}
                <div className="mb-4">
                    <label className="block mb-2">
                        Password
                    </label>
                    <input
                        type="password"
                        className="w-full border rounded-lg px-4 py-3"
                        value={form.password}
                        onChange={(e) => setForm({
                            ...form,
                            password: e.target.value
                        })}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                        Leave blank if unchanged
                    </p>
                </div>

                {/* ROLE */}
                <div className="mb-6">
                    <label className="block mb-2">
                        Role
                    </label>
                    <select
                        className="w-full border rounded-lg px-4 py-3"
                        value={form.role}
                        onChange={(e) => setForm({
                            ...form,
                            role: e.target.value
                        })}
                    >
                        <option value="">
                            Select Role
                        </option>
                        <option value="owner">
                            Owner
                        </option>
                        <option value="finance">
                            Finance
                        </option>
                    </select>
                </div>
                <button
                    type="submit"
                    className="bg-black text-white px-6 py-3 rounded-lg"
                >
                    Update User
                </button>
            </form>
        </div>
    );
}
export default UserEditPage;