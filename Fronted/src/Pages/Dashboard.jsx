
import { useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  email: "",
  age: "",
  marks: "",
  city: "",
  department: ""
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "admin";

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await API.get("/students");
      setStudents(response.data.students || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...form,
      age: Number(form.age),
      marks: Number(form.marks)
    };

    try {
      if (editingId) {
        await API.put(`/students/${editingId}`, payload);
      } else {
        await API.post("/students", payload);
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadStudents();
    } catch (err) {
      setError(err.response?.data?.message || "Operation failed");
    }
  };

  const editStudent = (student) => {
    setForm({
      name: student.name,
      email: student.email,
      age: student.age,
      marks: student.marks,
      city: student.city,
      department: student.department
    });
    setEditingId(student._id);
    setShowForm(true);
  };

  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;

    try {
      await API.delete(`/students/${id}`);
      await loadStudents();
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed");
    }
  };

  const filteredStudents = students.filter((student) =>
    [student.name, student.email, student.city, student.department]
      .some((value) => value?.toLowerCase().includes(search.toLowerCase()))
  );

  const averageMarks = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.marks, 0) / students.length)
    : 0;

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">S</div>
          <h2>Student<span>Hub</span></h2>
        </div>

        <p className="menu-label">MAIN MENU</p>
        <div className="side-link active">▦ &nbsp; Dashboard</div>
        <div className="side-link">♙ &nbsp; Students</div>

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="avatar">{user?.name?.charAt(0) || "U"}</div>
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>Logout ↗</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back, {user?.name}!</p>
          </div>
          <span className="role-pill">{user?.role}</span>
        </header>

        {error && <div className="error-message">{error}</div>}

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Students</span>
            <h2>{students.length}</h2>
            <small>Registered students</small>
          </div>
          <div className="stat-card">
            <span>Average Marks</span>
            <h2>{averageMarks}%</h2>
            <small>Overall performance</small>
          </div>
          <div className="stat-card">
            <span>Departments</span>
            <h2>{new Set(students.map(s => s.department)).size}</h2>
            <small>Active departments</small>
          </div>
        </section>

        <section className="student-section">
          <div className="section-heading">
            <div>
              <h2>Student Records</h2>
              <p>Manage and view all student information</p>
            </div>
            {isAdmin && (
              <button className="primary-btn add-btn" onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
                setShowForm(!showForm);
              }}>
                + Add Student
              </button>
            )}
          </div>

          {showForm && isAdmin && (
            <form className="student-form" onSubmit={handleSubmit}>
              <h3>{editingId ? "Edit Student" : "Add New Student"}</h3>
              <div className="form-grid">
                {["name", "email", "age", "marks", "city", "department"].map((field) => (
                  <input
                    key={field}
                    type={["age", "marks"].includes(field) ? "number" : field === "email" ? "email" : "text"}
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={form[field]}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    required
                    min={["age", "marks"].includes(field) ? "0" : undefined}
                    max={field === "marks" ? "100" : undefined}
                  />
                ))}
              </div>
              <div className="form-actions">
                <button className="primary-btn">{editingId ? "Update Student" : "Save Student"}</button>
                <button type="button" className="cancel-btn" onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyForm);
                }}>Cancel</button>
              </div>
            </form>
          )}

          <input
            className="search-input"
            placeholder="Search by name, email, city or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {loading ? <p>Loading students...</p> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Marks</th>
                    <th>City</th>
                    <th>Department</th>
                    {isAdmin && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td><strong>{student.name}</strong></td>
                      <td>{student.email}</td>
                      <td>{student.age}</td>
                      <td><span className="marks-pill">{student.marks}</span></td>
                      <td>{student.city}</td>
                      <td>{student.department}</td>
                      {isAdmin && (
                        <td className="actions">
                          <button onClick={() => editStudent(student)}>Edit</button>
                          <button className="delete-action" onClick={() => deleteStudent(student._id)}>Delete</button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr><td colSpan={isAdmin ? 7 : 6} className="empty-row">No students found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
