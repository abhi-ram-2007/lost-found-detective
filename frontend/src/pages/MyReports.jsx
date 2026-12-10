
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, API_BASE_URL } from "../services/api";

function MyReports() {
    const { token } = useAuth();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [deletingId, setDeletingId] = useState("");
    const [markingId, setMarkingId] = useState("");

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await api.getMyLostItems(token);
                setItems(response.items || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, [token]);

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this report?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(id);
            setError("");
            setSuccess("");

            await api.deleteLostItem(id, token);

            setItems((previousItems) =>
                previousItems.filter((item) => item._id !== id)
            );

            setSuccess("Report deleted successfully.");
        } catch (err) {
            setError(err.message);
        } finally {
            setDeletingId("");
        }
    };

    const handleMarkFound = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to mark this item as found?"
        );

        if (!confirmed) return;

        try {
            setMarkingId(id);
            setError("");
            setSuccess("");

            const response = await api.markItemAsFound(id, token);

            setItems((previousItems) =>
                previousItems.map((item) =>
                    item._id === id
                        ? { ...item, status: "found" }
                        : item
                )
            );

            setSuccess(response.message);
        } catch (err) {
            setError(err.message);
        } finally {
            setMarkingId("");
        }
    };

    return (
        <main className="reports-page">
            <header className="reports-header">
                <div>
                    <p className="eyebrow">LOST & FOUND DETECTIVE</p>
                    <h1>My Reports</h1>
                    <p className="subtitle">
                        Manage the lost items you have reported.
                    </p>
                </div>

                <Link to="/dashboard" className="back-link">
                    ← Dashboard
                </Link>
            </header>

            {loading && <p>Loading your reports...</p>}

            {error && (
                <div className="error-message">{error}</div>
            )}

            {success && (
                <div className="success-message">{success}</div>
            )}

            {!loading && !error && items.length === 0 && (
                <section className="empty-state">
                    <h2>No reports yet</h2>
                    <p>You haven't reported any lost items.</p>
                    <Link
                        to="/report-lost-item"
                        className="primary-button"
                    >
                        Report Lost Item
                    </Link>
                </section>
            )}

            {!loading && items.length > 0 && (
                <section className="reports-grid">
                    {items.map((item) => (
                        <article
                            className="report-card"
                            key={item._id}
                        >
                            <div className="report-card-top">
                                <span className="report-category">
                                    {item.category}
                                </span>

                                <span className="report-status">
                                    {item.status}
                                </span>
                            </div>

                            {item.image ? (
                                <img
                                    src={`${API_BASE_URL}${item.image}`}
                                    alt={item.itemName}
                                    className="report-image"
                                />
                            ) : (
                                <div className="report-image-placeholder">
                                    📦
                                    <span>No photo available</span>
                                </div>
                            )}

                            <h2>{item.itemName}</h2>
                            <p>{item.description}</p>

                            <div className="report-details">
                                <span>
                                    <strong>Location:</strong>{" "}
                                    {item.location}
                                </span>

                                <span>
                                    <strong>Date lost:</strong>{" "}
                                    {new Date(
                                        item.dateLost
                                    ).toLocaleDateString()}
                                </span>
                            </div>

                            <div className="report-actions">
                                <Link
                                    to={`/edit-item/${item._id}`}
                                    className="primary-button"
                                >
                                    Edit Report
                                </Link>

                                <button
                                    type="button"
                                    className="delete-button"
                                    onClick={() =>
                                        handleDelete(item._id)
                                    }
                                    disabled={
                                        deletingId === item._id ||
                                        markingId === item._id
                                    }
                                >
                                    {deletingId === item._id
                                        ? "Deleting..."
                                        : "Delete Report"}
                                </button>

                                {item.status === "lost" && (
                                    <button
                                        type="button"
                                        className="found-button"
                                        onClick={() =>
                                            handleMarkFound(item._id)
                                        }
                                        disabled={
                                            markingId === item._id ||
                                            deletingId === item._id
                                        }
                                    >
                                        {markingId === item._id
                                            ? "Updating..."
                                            : "Mark as Found"}
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </section>
            )}

            <Link
                to="/report-lost-item"
                className="primary-button"
            >
                + Report Another Item
            </Link>
        </main>
    );
}

export default MyReports;
