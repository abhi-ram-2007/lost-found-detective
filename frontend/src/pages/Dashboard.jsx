import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="dashboard">
            <header className="dashboard-header">
                <div className="dashboard-brand">
                    <span>🔎</span>
                    <span>Lost & Found Detective</span>
                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </header>

            <main className="dashboard-content">
                <div className="welcome-panel">
                    <p className="eyebrow">YOUR DASHBOARD</p>
                    <h1>Welcome, {user?.name || "User"}!</h1>
                    <p>
                        Your journey to finding lost belongings starts here.
                    </p>
                </div>

                <section className="profile-card">
                    <h2>Account Information</h2>

                    <div className="profile-row">
                        <span>Name</span>
                        <strong>{user?.name}</strong>
                    </div>

                    <div className="profile-row">
                        <span>Email</span>
                        <strong>{user?.email}</strong>
                    </div>

                    <div className="profile-row">
                        <span>Role</span>
                        <strong>{user?.role}</strong>
                    </div>

                    <div className="profile-row">
                        <span>Verification</span>
                        <strong>
                            {user?.isVerified ? "Verified" : "Not verified"}
                        </strong>
                    </div>
                </section>

                <section className="feature-grid">
                    <article className="feature-card">
                        <span>📦</span>
                        <h3>Report Lost Item</h3>
                        <p>
                            Report belongings that you have lost.
                        </p>
                        <Link to="/report-lost-item" className="primary-button">
                            Report Item
                        </Link>
                    </article>

                    <article className="feature-card">
                        <span>📋</span>
                        <h3>My Reports</h3>
                        <p>
                            View all the items you have reported.
                        </p>
                        <Link to="/my-reports" className="primary-button">
                            View Reports
                        </Link>
                    </article>

                    <article className="feature-card">
                        <span>🔍</span>
                        <h3>Find Items</h3>
                        <p>
                            Explore items reported by other users.
                        </p>
                        <Link to="/find-items" className="primary-button">
                            Find Items
                        </Link>
                    </article>

                    <article className="feature-card">
                        <span>💬</span>
                        <h3>Messages</h3>
                        <p>
                            Read messages from people who may have
                            information about your lost items.
                        </p>
                        <Link to="/messages" className="primary-button">
                            Open Inbox
                        </Link>
                    </article>

                    <article className="feature-card">
                        <span>🔔</span>
                        <h3>Notifications</h3>
                        <p>
                            Stay updated when someone sends you a message.
                        </p>
                        <Link to="/notifications" className="primary-button">
                            View Notifications
                        </Link>
                    </article>

                    <article className="feature-card">
                        <span>🤖</span>
                        <h3>AI Detection</h3>
                        <p>
                            Discover possible matches with AI assistance.
                        </p>
                        <Link to="/find-items" className="primary-button">
                            Try AI Detection
                        </Link>
                    </article>
                </section>
            </main>
        </div>
    );
}

export default Dashboard;
