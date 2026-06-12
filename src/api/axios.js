import axios from "axios";

const api = axios.create({
    baseURL: "https://trsapi-production.up.railway.app/api",
    headers: {
        Accept: "application/json",
    },
});

// Attach token ke setiap request
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Auto-logout kalau token expired / invalid
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            // hanya redirect kalau bukan sedang di halaman login
            if (window.location.pathname !== "/") {
                window.location.href = "/";
            }
        }
        return Promise.reject(error);
    }
);

export default api;

// const api = axios.create({
//     baseURL: "http://127.0.0.1:8000/api",
//     headers: {
//         Accept: "application/json",
//     },
// });

// api.interceptors.request.use(
//     (config) => {
//         const token = localStorage.getItem("token");
//         if (token) {
//             config.headers.Authorization = `Bearer ${token}`
//         }
//         return config;
//         (error)=> {
//             return Promise.reject(error);
//         }
//     }
// );

// export default api;