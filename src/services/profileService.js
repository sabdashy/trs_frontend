import api from "../api/axios";

// PUT /profile — update name + email user yang sedang login
export const updateProfile = async (data) => {
    const response = await api.put("/profile", data);
    return response.data;
};

// PUT /profile/password — ganti password
// Body: { current_password, password, password_confirmation }
export const changePassword = async (data) => {
    const response = await api.put("/profile/password", data);
    return response.data;
};
