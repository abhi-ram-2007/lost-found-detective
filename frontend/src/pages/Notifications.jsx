
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

function Notifications() {
    const { token } = useAuth();

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.getMyNotifications(token);
            setNotifications(response.notifications || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchNotifications();
        }
    }, [token]);

    const handleMarkAsRead = async (id) => {
        try {
            await api.markNotificationAsRead(id, token);

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification._id === id
                        ? { ...notification, isRead: true }
                        : notification
                )
            );
        } catch (err) {
            setError(err.message);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await api.markAllNotificationsAsRead(token);

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );
        } catch (err) {
            setError(err.message);
        }
    };

    const unreadCount = notifications.filter(
        (notification) => !notification.isRead
    ).length;

    if (loading) {
        return (
            <div className="notifications-page">
                <p>Loading notifications...</p>
            </div>
        );
    }

    return (
        <div className="notifications-page">
            <div className="notifications-header">
                <div>
                    <h1>Notifications</h1>
                    <p>
                        You have {unreadCount} unread notification(s).
                    </p>
                </div>

                {unreadCount > 0 && (
                    <button
                        className="mark-all-read-button"
                        onClick={handleMarkAllAsRead}
                    >
                        Mark All as Read
                    </button>
                )}
            </div>

            {error && (
                <div className="notification-error">
                    {error}
                </div>
            )}

            {notifications.length === 0 ? (
                <div className="empty-notifications">
                    <h2>No notifications yet</h2>
                    <p>
                        Notifications about new messages will appear here.
                    </p>
                </div>
            ) : (
                <div className="notifications-list">
                    {notifications.map((notification) => (
                        <div
                            key={notification._id}
                            className={`notification-card ${
                                notification.isRead ? "read" : "unread"
                            }`}
                        >
                            <div className="notification-content">
                                <h3>{notification.title}</h3>

                                <p>{notification.message}</p>

                                {notification.relatedItem && (
                                    <Link
                                        to={`/item/${notification.relatedItem._id}`}
                                        className="notification-item-link"
                                    >
                                        View Related Item
                                    </Link>
                                )}

                                <small>
                                    {new Date(
                                        notification.createdAt
                                    ).toLocaleString()}
                                </small>
                            </div>

                            {!notification.isRead && (
                                <button
                                    className="mark-read-button"
                                    onClick={() =>
                                        handleMarkAsRead(notification._id)
                                    }
                                >
                                    Mark as Read
                                </button>
                            )}

                            {notification.isRead && (
                                <span className="read-label">
                                    Read
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Notifications;
