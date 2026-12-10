
const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

// Base backend URL for loading uploaded images
export const API_BASE_URL = API_URL.replace(/\/api$/, "");

async function request(endpoint, options = {}) {
    const isFormData =
        typeof FormData !== "undefined" &&
        options.body instanceof FormData;

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            ...(isFormData ? {} : {
                "Content-Type": "application/json"
            }),
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

export const api = {
    register: (userData) =>
        request("/auth/register", {
            method: "POST",
            body: JSON.stringify(userData)
        }),

    login: (credentials) =>
        request("/auth/login", {
            method: "POST",
            body: JSON.stringify(credentials)
        }),

    getMe: (token) =>
        request("/auth/me", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    // Lost Item APIs
    createLostItem: (itemData, token) =>
        request("/lost-items", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: itemData
        }),

    getLostItems: (token) =>
        request("/lost-items", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    findSimilarItems: (imageData, token) =>
        request("/lost-items/find-similar", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: imageData
        }),

    getMyLostItems: (token) =>
        request("/lost-items/my-items", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    // Messaging APIs
    sendMessage: (itemId, message, token) =>
        request("/messages", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ itemId, message })
        }),

    getMyMessages: (token) =>
        request("/messages/my-messages", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    // Notification APIs
    getMyNotifications: (token) =>
        request("/notifications", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    markNotificationAsRead: (id, token) =>
        request(`/notifications/${id}/read`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    markAllNotificationsAsRead: (token) =>
        request("/notifications/mark-all-read", {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    // Edit and Delete APIs
    updateLostItem: (id, itemData, token) =>
        request(`/lost-items/${id}`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: itemData
        }),

    deleteLostItem: (id, token) =>
        request(`/lost-items/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    markItemAsFound: (id, token) =>
        request(`/lost-items/${id}/found`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    // Admin APIs
    getAdminStats: (token) =>
        request("/admin/stats", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    getAllUsers: (token) =>
        request("/admin/users", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    getAllAdminItems: (token) =>
        request("/admin/items", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    adminDeleteItem: (id, token) =>
        request(`/admin/items/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    adminDeleteUser: (id, token) =>
        request(`/admin/users/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }),

    updateUserRole: (id, role, token) =>
        request(`/admin/users/${id}/role`, {
            method: "PATCH",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ role })
        })
};