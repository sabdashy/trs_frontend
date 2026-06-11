import {useState} from "react";
import {useNavigate} from "react-router-dom";
import {createUser} from "../services/userService";
import { useToast } from "../components/ui/ToastProvider";

function UserCreatePage() {
    const navigate = useNavigate();
    const toast = useToast();
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        role: "",
    });
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createUser(form);
            toast.success("User created!");
            navigate("/dashboard/users");
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal menyimpan user.");
        }
    };
    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">Create User</h1>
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
                        onChange={(e) =>setForm({
                            ...form,
                            password:
                                e.target.value
                        })}
                    />
                </div>

                {/* ROLE */}
                <div className="mb-6">
                    <label className="block mb-2">
                        Role
                    </label>
                    <select
                        className="w-full border rounded-lg px-4 py-3"
                        value={form.role}
                        onChange={(e) =>setForm({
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
                    Save User
                </button>
            </form>
        </div>
    );
}
export default UserCreatePage;