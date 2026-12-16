import { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/useAuth";

const emptyForm = {
  name: "",
  email: "",
  age: "",
  marks: "",
  city: "",
  department: ""
};

const initialStats = {
  totalStudents: 0,
  averageMarks: 0,
  departmentCount: 0,
  departments: []
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    city: "",
    department: "",
    minAge: "",
    maxAge: "",
    minMarks: "",
    maxMarks: "",
    sortBy: "createdAt",
    sort: "desc",
    limit: "10"
  });
  const [page, setPage] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "admin";

  const loadStudents = useCallback(async (signal) => {
    try {
      const response = await API.get("/students", {
        signal,
        params: {
          q: search.trim() || undefined,
          ...Object.fromEntries(
            Object.entries(filters).map(([key, value]) => [key, value || undefined])
          ),
          page,
          limit: filters.limit
        }
      });

      const data = response.data;
      const lastPage = Math.max(1, data.totalPages || 0);
      if (page > lastPage) {
        setLoading(true);
        setPage(lastPage);
        return;
      }

      setStudents(data.students);
      setTotalStudents(data.totalStudents);
      setTotalPages(data.totalPages);
      setStats(data.stats);
      setError("");
    } catch (requestError) {
      if (requestError.code !== "ERR_CANCELED") {
        setError(requestError.response?.data?.message || "Could not load students");
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [filters, page, search]);

  useEffect(() => {
    const controller = new AbortController();
    // This effect synchronizes the table with the current API query.
    // oxlint-disable-next-line react/set-state-in-effect
    loadStudents(controller.signal);
    return () => controller.abort();
  }, [loadStudents, refreshKey]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setLoading(true);
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setError("");
    setSaving(true);
    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      age: Number(form.age),
      marks: Number(form.marks),
      city: form.city.trim(),
      department: form.department.trim()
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
      setLoading(true);
      setPage(1);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save student");
    } finally {
      setSaving(false);
    }
  };

  const editStudent = (student) => {
    setForm({
      name: student.name,
      email: student.email,
      age: String(student.age),
      marks: String(student.marks),
      city: student.city,
      department: student.department
    });
    setEditingId(student._id);
    setShowForm(true);
    setError("");
  };

  const deleteStudent = async (student) => {
    if (!window.confirm(`Delete the student record for ${student.name}?`)) return;

    setDeletingId(student._id);
    setError("");
    try {
      await API.delete(`/students/${student._id}`);
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete student");
    } finally {
      setDeletingId(null);
    }
  };

  const startNewStudent = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm((visible) => !visible);
    setError("");
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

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

        {error && <div className="error-message" role="alert">{error}</div>}

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Students</span>
            <h2>{stats.totalStudents}</h2>
            <small>All registered student records</small>
          </div>
          <div className="stat-card">
            <span>Average Marks</span>
            <h2>{stats.averageMarks}%</h2>
            <small>Overall performance</small>
          </div>
          <div className="stat-card">
            <span>Departments</span>
            <h2>{stats.departmentCount}</h2>
            <small>Active departments</small>
          </div>
        </section>

        <section className="student-section">
          <div className="section-heading">
            <div>
              <h2>Student Records</h2>
              <p>{totalStudents} matching records</p>
            </div>
            {isAdmin && (
              <button className="primary-btn add-btn" onClick={startNewStudent}>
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
                    aria-label={field.charAt(0).toUpperCase() + field.slice(1)}
                    name={field}
                    type={
                      ["age", "marks"].includes(field) ? "number" :
                      field === "email" ? "email" : "text"
                    }
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    value={form[field]}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      [field]: event.target.value
                    }))}
                    required
                    maxLength={["name", "city", "department"].includes(field) ? 100 : 254}
                    min={field === "age" ? "1" : field === "marks" ? "0" : undefined}
                    max={field === "age" ? "120" : field === "marks" ? "100" : undefined}
                    step={field === "marks" ? "any" : undefined}
                  />
                ))}
              </div>
              <div className="form-actions">
                <button className="primary-btn" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Student" : "Save Student"}
                </button>
                <button type="button" className="cancel-btn" onClick={cancelForm} disabled={saving}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="student-filters">
            <input
              className="search-input"
              aria-label="Search student records"
              placeholder="Search by name, email, city or department..."
              maxLength={100}
              value={search}
              onChange={(event) => {
                setLoading(true);
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            <input
              className="filter-input"
              aria-label="Filter by city"
              name="city"
              placeholder="Filter by city"
              value={filters.city}
              onChange={handleFilterChange}
            />
            <select
              className="filter-input"
              aria-label="Filter by department"
              name="department"
              value={filters.department}
              onChange={handleFilterChange}
            >
              <option value="">All departments</option>
              {stats.departments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
            <input
              className="filter-input"
              aria-label="Minimum age"
              name="minAge"
              type="number"
              min="1"
              max="120"
              placeholder="Min age"
              value={filters.minAge}
              onChange={handleFilterChange}
            />
            <input
              className="filter-input"
              aria-label="Maximum age"
              name="maxAge"
              type="number"
              min="1"
              max="120"
              placeholder="Max age"
              value={filters.maxAge}
              onChange={handleFilterChange}
            />
            <input
              className="filter-input"
              aria-label="Minimum marks"
              name="minMarks"
              type="number"
              min="0"
              max="100"
              placeholder="Min marks"
              value={filters.minMarks}
              onChange={handleFilterChange}
            />
            <input
              className="filter-input"
              aria-label="Maximum marks"
              name="maxMarks"
              type="number"
              min="0"
              max="100"
              placeholder="Max marks"
              value={filters.maxMarks}
              onChange={handleFilterChange}
            />
            <select
              className="filter-input"
              aria-label="Sort records by"
              name="sortBy"
              value={filters.sortBy}
              onChange={handleFilterChange}
            >
              <option value="createdAt">Newest</option>
              <option value="name">Name</option>
              <option value="age">Age</option>
              <option value="marks">Marks</option>
              <option value="city">City</option>
              <option value="department">Department</option>
            </select>
            <select
              className="filter-input"
              aria-label="Sort direction"
              name="sort"
              value={filters.sort}
              onChange={handleFilterChange}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
            <select
              className="filter-input"
              aria-label="Records per page"
              name="limit"
              value={filters.limit}
              onChange={handleFilterChange}
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
            </select>
          </div>

          {loading ? <p>Loading students...</p> : (
            <>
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
                    {students.map((student) => (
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
                            <button
                              className="delete-action"
                              disabled={deletingId === student._id}
                              onClick={() => deleteStudent(student)}
                            >
                              {deletingId === student._id ? "Deleting..." : "Delete"}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {students.length === 0 && (
                      <tr>
                        <td colSpan={isAdmin ? 7 : 6} className="empty-row">
                          {stats.totalStudents === 0
                            ? "No student records available"
                            : "No students match these filters"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <span>
                  Page {Math.min(page, Math.max(totalPages, 1))} of {Math.max(totalPages, 1)}
                </span>
                <div>
                  <button
                    className="cancel-btn"
                    disabled={page <= 1 || loading}
                    onClick={() => {
                      setLoading(true);
                      setPage((current) => current - 1);
                    }}
                  >
                    Previous
                  </button>
                  <button
                    className="cancel-btn"
                    disabled={page >= totalPages || loading}
                    onClick={() => {
                      setLoading(true);
                      setPage((current) => current + 1);
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
