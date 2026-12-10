
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

function AdminDashboard() {
    const { token } = useAuth();

    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [items, setItems] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [userSearch, setUserSearch] = useState("");
    const [userRoleFilter, setUserRoleFilter] = useState("all");

    const [itemSearch, setItemSearch] = useState("");
    const [itemStatusFilter, setItemStatusFilter] = useState("all");

    const [processingId, setProcessingId] = useState(null);

    const loadAdminData = useCallback(async (showRefresh = false) => {
        if (!token) return;

        if (showRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const [statsData, usersData, itemsData] =
                await Promise.all([
                    api.getAdminStats(token),
                    api.getAllUsers(token),
                    api.getAllAdminItems(token)
                ]);

            setStats(statsData.stats);
            setUsers(usersData.users);
            setItems(itemsData.items);
            setError("");
        } catch (err) {
            setError(err.message || "Unable to load admin data.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [token]);

    useEffect(() => {
        loadAdminData();
    }, [loadAdminData]);

    // Filter users
    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const search = userSearch.toLowerCase();

            const matchesSearch =
                user.name.toLowerCase().includes(search) ||
                user.email.toLowerCase().includes(search);

            const matchesRole =
                userRoleFilter === "all" ||
                user.role === userRoleFilter;

            return matchesSearch && matchesRole;
        });
    }, [users, userSearch, userRoleFilter]);

    // Filter reports
    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const search = itemSearch.toLowerCase();

            const matchesSearch =
                item.itemName.toLowerCase().includes(search) ||
                item.location.toLowerCase().includes(search) ||
                item.category.toLowerCase().includes(search) ||
                (item.user?.name || "").toLowerCase().includes(search);

            const matchesStatus =
                itemStatusFilter === "all" ||
                item.status === itemStatusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [items, itemSearch, itemStatusFilter]);

    // Delete report
    const handleDeleteItem = async (item) => {
        const confirmed = window.confirm(
            `Permanently delete the report "${item.itemName}"?`
        );

        if (!confirmed) return;

        try {
            setProcessingId(item._id);

            await api.adminDeleteItem(item._id, token);

            setItems((previous) =>
                previous.filter((entry) => entry._id !== item._id)
            );

            await loadAdminData(true);

            window.alert("Report deleted successfully.");
        } catch (err) {
            window.alert(err.message);
        } finally {
            setProcessingId(null);
        }
    };

    // Delete ordinary user
    const handleDeleteUser = async (user) => {
        const confirmed = window.confirm(
            `Permanently delete ${user.name} (${user.email}) and their reports, messages and notifications?`
        );

        if (!confirmed) return;

        try {
            setProcessingId(user._id);

            await api.adminDeleteUser(user._id, token);

            setUsers((previous) =>
                previous.filter((entry) => entry._id !== user._id)
            );

            await loadAdminData(true);

            window.alert("User and associated data deleted successfully.");
        } catch (err) {
            window.alert(err.message);
        } finally {
            setProcessingId(null);
        }
    };

    // Promote or demote user
    const handleRoleChange = async (user) => {
        const newRole = user.role === "admin" ? "user" : "admin";

        const confirmed = window.confirm(
            `Change ${user.name}'s role to ${newRole}?`
        );

        if (!confirmed) return;

        try {
            setProcessingId(user._id);

            await api.updateUserRole(user._id, newRole, token);

            await loadAdminData(true);

            window.alert(`User role changed to ${newRole}.`);
        } catch (err) {
            window.alert(err.message);
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <p>Loading admin dashboard...</p>
            </div>
        );
    }

    if (error && !stats) {
        return (
            <div className="page-container">
                <h2>Admin Access Error</h2>
                <p>{error}</p>
                <Link to="/dashboard">Back to Dashboard</Link>
            </div>
        );
    }

    return (
        <div className="page-container admin-dashboard">

            <div className="admin-header">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>Manage users, reports and platform activity.</p>
                </div>

                <button
                    type="button"
                    className="admin-refresh-button"
                    onClick={() => loadAdminData(true)}
                    disabled={refreshing}
                >
                    {refreshing ? "Refreshing..." : "Refresh Dashboard"}
                </button>
            </div>

            {error && <p className="admin-error">{error}</p>}

            {/* Statistics */}
            <section className="admin-stats-section">
                <h2>Platform Overview</h2>

                <div className="dashboard-grid">
                    <div className="dashboard-card">
                        <h3>Total Users</h3>
                        <p>{stats?.totalUsers ?? 0}</p>
                    </div>

                    <div className="dashboard-card">
                        <h3>Total Admins</h3>
                        <p>{stats?.totalAdmins ?? 0}</p>
                    </div>

                    <div className="dashboard-card">
                        <h3>Total Reports</h3>
                        <p>{stats?.totalItems ?? 0}</p>
                    </div>

                    <div className="dashboard-card">
                        <h3>Lost Items</h3>
                        <p>{stats?.lostItems ?? 0}</p>
                    </div>

                    <div className="dashboard-card">
                        <h3>Found Items</h3>
                        <p>{stats?.foundItems ?? 0}</p>
                    </div>
                </div>
            </section>

            {/* User Management */}
            <section className="admin-management-section">
                <div className="admin-section-header">
                    <div>
                        <h2>User Management</h2>
                        <p>{filteredUsers.length} of {users.length} users</p>
                    </div>
                </div>

                <div className="admin-filter-bar">
                    <input
                        type="search"
                        placeholder="Search by name or email..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                    />

                    <select
                        value={userRoleFilter}
                        onChange={(e) => setUserRoleFilter(e.target.value)}
                    >
                        <option value="all">All Roles</option>
                        <option value="user">Users</option>
                        <option value="admin">Admins</option>
                    </select>
                </div>

                {filteredUsers.length === 0 ? (
                    <p className="admin-empty">No matching users found.</p>
                ) : (
                    <div className="admin-list">
                        {filteredUsers.map((user) => (
                            <div
                                className="admin-list-card admin-user-card"
                                key={user._id}
                            >
                                <div className="admin-user-info">
                                    <h3>{user.name}</h3>
                                    <p>{user.email}</p>

                                    <span className={`admin-role ${user.role}`}>
                                        {user.role}
                                    </span>

                                    <p className="admin-user-date">
                                        Joined:{" "}
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </p>
                                </div>

                                <div className="admin-actions">
                                    <button
                                        type="button"
                                        className="admin-role-button"
                                        disabled={processingId === user._id}
                                        onClick={() => handleRoleChange(user)}
                                    >
                                        {user.role === "admin"
                                            ? "Demote to User"
                                            : "Promote to Admin"}
                                    </button>

                                    {user.role !== "admin" && (
                                        <button
                                            type="button"
                                            className="delete-button"
                                            disabled={processingId === user._id}
                                            onClick={() => handleDeleteUser(user)}
                                        >
                                            {processingId === user._id
                                                ? "Processing..."
                                                : "Delete User"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Report Management */}
            <section className="admin-management-section">
                <div className="admin-section-header">
                    <div>
                        <h2>Report Management</h2>
                        <p>{filteredItems.length} of {items.length} reports</p>
                    </div>
                </div>

                <div className="admin-filter-bar">
                    <input
                        type="search"
                        placeholder="Search item, location, category or owner..."
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                    />

                    <select
                        value={itemStatusFilter}
                        onChange={(e) => setItemStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="lost">Lost</option>
                        <option value="found">Found</option>
                        <option value="closed">Closed</option>
                    </select>
                </div>

                {filteredItems.length === 0 ? (
                    <p className="admin-empty">No matching reports found.</p>
                ) : (
                    <div className="admin-list">
                        {filteredItems.map((item) => (
                            <div
                                className="admin-list-card admin-report-card"
                                key={item._id}
                            >
                                <div>
                                    <h3>{item.itemName}</h3>

                                    <p>Category: {item.category}</p>
                                    <p>Location: {item.location}</p>

                                    <p>
                                        Reported by:{" "}
                                        {item.user?.name || "Unknown"}
                                    </p>

                                    <span className={`admin-role ${item.status}`}>
                                        {item.status}
                                    </span>
                                </div>

                                <div className="admin-actions">
                                    <Link
                                        className="admin-view-button"
                                        to={`/item/${item._id}`}
                                    >
                                        View Report
                                    </Link>

                                    <button
                                        type="button"
                                        className="delete-button"
                                        disabled={processingId === item._id}
                                        onClick={() => handleDeleteItem(item)}
                                    >
                                        {processingId === item._id
                                            ? "Deleting..."
                                            : "Delete Report"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

        </div>
    );
}

export default AdminDashboard;
