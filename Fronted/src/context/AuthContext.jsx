
import { useState } from "react";
import AuthContext from "./authContext";
import API from "../services/api";

function getSavedUser() {
  let savedUser;
  let token;
  try {
    savedUser = localStorage.getItem("user");
    token = localStorage.getItem("token");
  } catch {
    return null;
  }

  let user;
  try {
    user = savedUser ? JSON.parse(savedUser) : null;
  } catch {
    user = null;
  }

  if (
    token &&
    user &&
    typeof user.id === "string" &&
    typeof user.name === "string" &&
    ["admin", "student"].includes(user.role)
  ) {
    return user;
  }

  try {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  } catch (error) {
    console.error("Unable to clear saved authentication data:", error.name || "Error");
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);

  // LOGIN
  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email: email.trim().toLowerCase(),
      password
    });

    const { token, user: loggedInUser } = response.data || {};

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
      name: name.trim(),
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
export default AuthContext;