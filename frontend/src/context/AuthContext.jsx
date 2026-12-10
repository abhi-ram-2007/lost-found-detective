
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(
        () => localStorage.getItem("token")
    );
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const verifyUser = async () => {
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await api.getMe(token);
                setUser(response.user);
            } catch (error) {
                localStorage.removeItem("token");
                setToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        verifyUser();
    }, [token]);

    const saveSession = (response) => {
        localStorage.setItem("token", response.token);
        setToken(response.token);
        setUser(response.user);
    };

    const login = async (email, password) => {
        const response = await api.login({
            email,
            password
        });

        saveSession(response);
        return response;
    };

    const register = async (name, email, password) => {
        const response = await api.register({
            name,
            email,
            password
        });

        saveSession(response);
        return response;
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
}
