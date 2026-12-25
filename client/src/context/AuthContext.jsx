import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem("peerpath_user");
        return saved ? JSON.parse(saved) : null;
    });
    const [token, setToken] = useState(() => localStorage.getItem("peerpath_token"));
    const [loading, setLoading] = useState(false);

    const login = (userData, jwtToken) => {
        setUser(userData);
        setToken(jwtToken);
        localStorage.setItem("peerpath_user", JSON.stringify(userData));
        localStorage.setItem("peerpath_token", jwtToken);
    };

    const updateUser = (updatedUser) => {
        setUser(updatedUser);
        localStorage.setItem("peerpath_user", JSON.stringify(updatedUser));
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem("peerpath_user");
        localStorage.removeItem("peerpath_token");
    };

    useEffect(() => {
        const syncUser = async () => {
            if (!token) return;
            try {
                setLoading(true);
                const res = await api.get("/users/me");
                updateUser(res.data);
            } catch {
                logout();
            } finally {
                setLoading(false);
            }
        };
        syncUser();
    }, [token]);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, updateUser, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
