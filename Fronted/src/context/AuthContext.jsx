
import {
  createContext,
  useContext,
  useState
} from "react";

import API from "../services/api";

const AuthContext = createContext(null);

function getSavedUser() {
  try {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);

  // LOGIN
  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email: email.trim().toLowerCase(),
      password
    });

    const { token, user: loggedInUser } = response.data;

    if (!token || !loggedInUser?.id || !loggedInUser?.role) {
      throw new Error("Invalid login response");
    }

    if (!["admin", "student"].includes(loggedInUser.role)) {
      throw new Error("Invalid user role");
    }

    // Replace previous session
    localStorage.setItem("token", token);
    localStorage.setItem(
      "user",
      JSON.stringify(loggedInUser)
    );

    setUser(loggedInUser);

    return loggedInUser;
  };

  // REGISTER
  const register = async (name, email, password) => {
    return API.post("/auth/register", {
      name,
      email: email.trim().toLowerCase(),
      password
    });
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);

    window.location.replace("/");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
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
  return useContext(AuthContext);
}
