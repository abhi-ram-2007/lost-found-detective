
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    MapContainer,
    TileLayer,
    Marker
} from "react-leaflet";
import { useAuth } from "../context/AuthContext";
import { api, API_BASE_URL } from "../services/api";

function ItemDetails() {
    const { id } = useParams();
    const { token, user } = useAuth();

    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [messageStatus, setMessageStatus] = useState("");

    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchItem = async () => {
            try {
                const response = await api.getLostItems(token);

                const foundItem = (response.items || []).find(
                    (entry) => entry._id === id
                );

                if (!foundItem) {
                    setError("Item not found.");
                } else {
                    setItem(foundItem);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchItem();
    }, [id, token]);

    const handleSendMessage = async (e) => {
        e.preventDefault();

        if (!message.trim()) {
            setMessageStatus("Please enter a message.");
            return;
        }

        try {
            setSending(true);
            setMessageStatus("");

            await api.sendMessage(id, message, token);

            setMessage("");
            setMessageStatus("Message sent successfully!");
        } catch (err) {
            setMessageStatus(err.message);
        } finally {
            setSending(false);
        }
    };

    if (loading) {
        return (
            <main className="find-page">
                <p>Loading item details...</p>
            </main>
        );
    }

    if (error || !item) {
        return (
            <main className="find-page">
                <div className="empty-state">
                    <h2>Item not found</h2>
                    <p>{error || "This item may no longer be available."}</p>
                    <Link to="/find-items" className="primary-button">
                        Back to Find Items
                    </Link>
                </div>
            </main>
        );
    }

    const latitude = Number(item.latitude);
    const longitude = Number(item.longitude);

    const hasCoordinates =
        item.latitude !== null &&
        item.latitude !== undefined &&
        item.latitude !== "" &&
        item.longitude !== null &&
        item.longitude !== undefined &&
        item.longitude !== "" &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180;

    return (
        <main className="item-details-page">
            <Link to="/find-items" className="back-link">
                ← Back to Find Items
            </Link>

            <section className="item-details-card">
                {item.image ? (
                    <img
                        src={`${API_BASE_URL}${item.image}`}
                        alt={item.itemName}
                        className="item-details-image"
                    />
                ) : (
                    <div className="item-details-placeholder">
                        📦
                        <span>No photo available</span>
                    </div>
                )}

                <div className="item-details-content">
                    <span className="report-category">
                        {item.category}
                    </span>

                    <h1>{item.itemName}</h1>

                    <p className="item-details-description">
                        {item.description}
                    </p>

                    <div className="item-information">
                        <div>
                            <span>Reported Location</span>
                            <strong>{item.location}</strong>
                        </div>

                        <div>
                            <span>Date Lost</span>
                            <strong>
                                {new Date(item.dateLost).toLocaleDateString()}
                            </strong>
                        </div>

                        <div>
                            <span>Reported By</span>
                            <strong>{item.user?.name || "User"}</strong>
                        </div>

                        <div>
                            <span>Report Status</span>
                            <strong>{item.status}</strong>
                        </div>
                    </div>

                    <div className="item-location-section">
                        <h2>Item Location on Map</h2>

                        {hasCoordinates ? (
                            <>
                                <p>
                                    Approximate reported location:
                                    {` ${item.location}`}
                                </p>

                                <MapContainer
                                    center={[latitude, longitude]}
                                    zoom={15}
                                    scrollWheelZoom={true}
                                    className="location-map"
                                >
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />

                                    <Marker
                                        position={[latitude, longitude]}
                                    />
                                </MapContainer>

                                <small>
                                    Latitude: {latitude.toFixed(6)} |
                                    Longitude: {longitude.toFixed(6)}
                                </small>
                            </>
                        ) : (
                            <p>
                                Map coordinates are not available for this
                                report. Reported address: {item.location}
                            </p>
                        )}
                    </div>

                    {user?._id !== item.user?._id ? (
                        <form
                            className="contact-form"
                            onSubmit={handleSendMessage}
                        >
                            <h2>Contact Reporter</h2>

                            <p>
                                Have information about this item?
                                Send a private message to the reporter.
                            </p>

                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Write your message here..."
                                rows="5"
                                maxLength="2000"
                                required
                            />

                            <button
                                type="submit"
                                className="primary-button"
                                disabled={sending}
                            >
                                {sending ? "Sending..." : "Send Message"}
                            </button>

                            {messageStatus && (
                                <p className="message-status">
                                    {messageStatus}
                                </p>
                            )}
                        </form>
                    ) : (
                        <p className="details-note">
                            This is your own report. You cannot contact yourself.
                        </p>
                    )}
                </div>
            </section>
        </main>
    );
}

export default ItemDetails;
