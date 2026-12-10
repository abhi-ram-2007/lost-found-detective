
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

function Messages() {
    const { token } = useAuth();

    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchMessages = async () => {
            try {
                const response = await api.getMyMessages(token);
                setMessages(response.messages || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchMessages();
    }, [token]);

    if (loading) {
        return (
            <main className="messages-page">
                <p>Loading messages...</p>
            </main>
        );
    }

    return (
        <main className="messages-page">
            <Link to="/dashboard" className="back-link">
                ← Back to Dashboard
            </Link>

            <div className="messages-header">
                <p className="eyebrow">YOUR INBOX</p>
                <h1>Received Messages</h1>
                <p>Messages from people who may have information about lost items.</p>
            </div>

            {error ? (
                <div className="empty-state">
                    <h2>Unable to load messages</h2>
                    <p>{error}</p>
                </div>
            ) : messages.length === 0 ? (
                <div className="empty-state">
                    <h2>No messages yet</h2>
                    <p>Messages from other users will appear here.</p>
                </div>
            ) : (
                <div className="messages-list">
                    {messages.map((msg) => (
                        <article className="message-card" key={msg._id}>
                            <div className="message-card-header">
                                <div>
                                    <h2>
                                        {msg.sender?.name || "Unknown User"}
                                    </h2>
                                    <span>
                                        About: {msg.lostItem?.itemName || "Unavailable item"}
                                    </span>
                                </div>

                                <span className="message-date">
                                    {new Date(msg.createdAt).toLocaleString()}
                                </span>
                            </div>

                            <p className="message-content">
                                {msg.message}
                            </p>
                        </article>
                    ))}
                </div>
            )}
        </main>
    );
}

export default Messages;
