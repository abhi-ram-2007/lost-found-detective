
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ReportLostItem from "./pages/ReportLostItem";
import MyReports from "./pages/MyReports";
import FindItems from "./pages/FindItems";
import ItemDetails from "./pages/ItemDetails";
import Messages from "./pages/Messages";
import EditItem from "./pages/EditItem";
import Notifications from "./pages/Notifications";
import AdminDashboard from "./pages/AdminDashboard";

function PublicRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loader"></div>
                <p>Loading...</p>
            </div>
        );
    }

    return user ? <Navigate to="/dashboard" replace /> : children;
}

function AppRoutes() {
    return (
        <Routes>
            <Route
                path="/"
                element={<Navigate to="/dashboard" replace />}
            />

            <Route
                path="/login"
                element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                }
            />

            <Route
                path="/register"
                element={
                    <PublicRoute>
                        <Register />
                    </PublicRoute>
                }
            />

            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route
                    path="/report-lost-item"
                    element={<ReportLostItem />}
                />
                <Route path="/my-reports" element={<MyReports />} />
                <Route path="/find-items" element={<FindItems />} />
                <Route path="/item/:id" element={<ItemDetails />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/edit-item/:id" element={<EditItem />} />
                <Route
                    path="/notifications"
                    element={<Notifications />}
                />
                <Route path="/admin" element={<AdminDashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
