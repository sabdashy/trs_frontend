import {useEffect, useState} from "react";
import { Link } from "react-router-dom";
import {getUsers, deleteUser} from "../services/userService";
import { useToast } from "../components/ui/ToastProvider";
import { useConfirm } from "../components/ui/ConfirmProvider";

function UserPage() {
    const [users, setUsers] = useState([]);
    const toast = useToast();
    const confirm = useConfirm();

    useEffect(() => {
        fetchUsers();
    }, []);
    const fetchUsers = async () => {
        try {
            const response = await getUsers();
            setUsers(response.data);
        } catch (error) {
            console.log(error);
        }
    };
    const handleDelete = async (id) => {
        const ok = await confirm({
            title: "Hapus user?",
            message: "Aksi ini tidak bisa dibatalkan.",
            confirmText: "Hapus",
            danger: true,
        });
        if (!ok) return;
        try {
            await deleteUser(id);
            toast.success("User deleted!");
            fetchUsers();
        } catch (error) {
            console.log(error.response?.data);
            toast.error(error.response?.data?.message ?? "Gagal menghapus user.");
        }
    };
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">
                    Users
                </h1>
                <Link
                    to="/dashboard/users/create"
                    className="bg-black text-white px-4 py-2 rounded-lg"
                >
                    Add User
                </Link>
            </div>
            <div className="bg-white rounded-2xl shadow overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="text-left p-4">
                                ID
                            </th>
                            <th className="text-left p-4">
                                Name
                            </th>
                            <th className="text-left p-4">
                                Email
                            </th>
                            <th className="text-left p-4">
                                Role
                            </th>
                            <th className="text-left p-4">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr
                                key={user.id}
                                className="border-t"
                            >
                                <td className="p-4">
                                    {user.id}
                                </td>
                                <td className="p-4">
                                    {user.name}
                                </td>
                                <td className="p-4">
                                    {user.email}
                                </td>
                                <td className="p-4">
                                    {user.role}
                                </td>
                                <td className="p-4">
                                    <div className="flex gap-2">
                                        <Link
                                            to={`/dashboard/users/edit/${user.id}`}
                                            className="bg-yellow-500 text-white px-4 py-2 rounded-lg"
                                        >
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(user.id)}
                                            className="bg-red-500 text-white px-4 py-2 rounded-lg"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
export default UserPage;