
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon">S</div>
          <h2>Student<span>Hub</span></h2>
        </div>

        <h1>Create Account</h1>
        <p className="auth-subtitle">Register as a student</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input name="name" placeholder="Your name" maxLength="100"
            value={form.name} onChange={handleChange} required />

          <label>Email Address</label>
          <input name="email" type="email" placeholder="Your email" maxLength="254"
            value={form.email} onChange={handleChange} required />

          <label>Password</label>
          <input name="password" type="password"
            placeholder="Minimum 6 characters"
            value={form.password} onChange={handleChange}
            minLength="6" maxLength="72" required />

          <button className="primary-btn" disabled={loading}>
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/">Login</Link>
        </p>
      </div>
    </div>
  );
}
