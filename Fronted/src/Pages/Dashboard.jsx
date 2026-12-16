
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
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const isAdmin = user?.role === "admin";

  // LOAD STUDENTS FROM BACKEND
  const loadStudents = useCallback(async (signal) => {
    try {
      setError("");

      const params = {
        q: search.trim() || undefined,
        ...Object.fromEntries(
          Object.entries(filters).map(([key, value]) => [
            key,
            value || undefined
          ])
        ),
        page,
        limit: filters.limit
      };

      const response = await API.get("/students", {
        params,
        signal
      });

      const data = response.data || {};

      // Safely handle API response
      const records = Array.isArray(data.students)
        ? data.students
        : [];

      const newStats = {
        totalStudents: Number(
          data.stats?.totalStudents ?? data.totalStudents ?? 0
        ),
        averageMarks: Number(data.stats?.averageMarks ?? 0),
        departmentCount: Number(data.stats?.departmentCount ?? 0),
        departments: Array.isArray(data.stats?.departments)
          ? data.stats.departments
          : []
      };

      const newTotalPages = Math.max(
        1,
        Number(data.totalPages || 1)
      );

      if (signal.aborted) return;

      // Correct page if records were deleted
      if (page > newTotalPages) {
        setPage(newTotalPages);
        return;
      }

      setStudents(records);
      setStats(newStats);
      setTotalStudents(Number(data.totalStudents ?? 0));
      setTotalPages(newTotalPages);

    } catch (err) {
      if (
        err.code !== "ERR_CANCELED" &&
        !signal.aborted
      ) {
        setError(
          err.response?.data?.message ||
          "Unable to load student records. Please try again."
        );

        setStudents([]);
        setStats(initialStats);
        setTotalStudents(0);
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [filters, page, search]);

  // FETCH WHEN FILTERS OR PAGE CHANGE
  useEffect(() => {
    const controller = new AbortController();

    loadStudents(controller.signal);

    return () => controller.abort();
  }, [loadStudents, refreshKey]);

  // FILTER CHANGE
  const handleFilterChange = (event) => {
    const { name, value } = event.target;

    setLoading(true);

    setFilters((current) => ({
      ...current,
      [name]: value
    }));

    setPage(1);
  };

  // SEARCH
  const handleSearch = (event) => {
    setSearch(event.target.value);
    setLoading(true);
    setPage(1);
  };

  // ADD OR UPDATE STUDENT
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || !isAdmin) return;

    setError("");
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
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
      setPage(1);
      setLoading(true);
      setRefreshKey((value) => value + 1);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save student."
      );
    } finally {
      setSaving(false);
    }
  };

  // EDIT STUDENT
  const editStudent = (student) => {
    if (!isAdmin) return;

    setForm({
      name: student.name || "",
      email: student.email || "",
      age: String(student.age ?? ""),
      marks: String(student.marks ?? ""),
      city: student.city || "",
      department: student.department || ""
    });

    setEditingId(student._id);
    setShowForm(true);
    setError("");
  };

  // DELETE STUDENT
  const deleteStudent = async (student) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}?`
    );

    if (!confirmed) return;

    setDeletingId(student._id);
    setError("");

    try {
      await API.delete(`/students/${student._id}`);

      setLoading(true);
      setRefreshKey((value) => value + 1);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete student."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // OPEN ADD FORM
  const startNewStudent = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm((current) => !current);
    setError("");
  };

  // CANCEL FORM
  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  // PAGINATION
  const previousPage = () => {
    if (page > 1) {
      setLoading(true);
      setPage((current) => current - 1);
    }
  };

  const nextPage = () => {
    if (page < totalPages) {
      setLoading(true);
      setPage((current) => current + 1);
    }
  };

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-brand">
          <div className="brand-icon">S</div>
          <h2>Student<span>Hub</span></h2>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <div className="side-link active">
          ▦ &nbsp; Dashboard
        </div>

        <div className="side-link">
          ♙ &nbsp; Students
        </div>

        <div className="sidebar-bottom">

          <div className="user-info">
            <div className="avatar">
              {user?.name?.charAt(0) || "U"}
            </div>

            <div>
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={logout}
          >
            Logout ↗
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* HEADER */}
        <header className="topbar">

          <div>
            <h1>Dashboard</h1>
            <p>Welcome back, {user?.name}!</p>
          </div>

          <span className="role-pill">
            {user?.role}
          </span>

        </header>

        {/* ERROR */}
        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {/* STATISTICS */}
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

        {/* STUDENT RECORDS */}
        <section className="student-section">

          <div className="section-heading">

            <div>
              <h2>Student Records</h2>
              <p>{totalStudents} matching records</p>
            </div>

            {isAdmin && (
              <button
                className="primary-btn add-btn"
                onClick={startNewStudent}
              >
                + Add Student
              </button>
            )}

          </div>

          {/* ADD / EDIT FORM */}
          {showForm && isAdmin && (

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >

              <h3>
                {editingId ? "Edit Student" : "Add New Student"}
              </h3>

              <div className="form-grid">

                {[
                  "name",
                  "email",
                  "age",
                  "marks",
                  "city",
                  "department"
                ].map((field) => (

                  <input
                    key={field}
                    name={field}
                    aria-label={field}
                    type={
                      field === "age" || field === "marks"
                        ? "number"
                        : field === "email"
                        ? "email"
                        : "text"
                    }
                    placeholder={
                      field.charAt(0).toUpperCase() +
                      field.slice(1)
                    }
                    value={form[field]}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [field]: event.target.value
                      }))
                    }
                    required
                    min={
                      field === "age"
                        ? 1
                        : field === "marks"
                        ? 0
                        : undefined
                    }
                    max={
                      field === "age"
                        ? 120
                        : field === "marks"
                        ? 100
                        : undefined
                    }
                  />

                ))}

              </div>

              <div className="form-actions">

                <button
                  className="primary-btn"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Student"
                    : "Save Student"}
                </button>

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={cancelForm}
                  disabled={saving}
                >
                  Cancel
                </button>

              </div>

            </form>

          )}

          {/* FILTERS */}
          <div className="student-filters">

            <input
              className="search-input"
              placeholder="Search by name, email, city or department..."
              value={search}
              onChange={handleSearch}
            />

            <input
              className="filter-input"
              name="city"
              placeholder="Filter by city"
              value={filters.city}
              onChange={handleFilterChange}
            />

            <select
              className="filter-input"
              name="department"
              value={filters.department}
              onChange={handleFilterChange}
            >
              <option value="">All departments</option>

              {stats.departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}

            </select>

            {[
              ["minAge", "Min age"],
              ["maxAge", "Max age"],
              ["minMarks", "Min marks"],
              ["maxMarks", "Max marks"]
            ].map(([name, placeholder]) => (

              <input
                key={name}
                className="filter-input"
                name={name}
                type="number"
                placeholder={placeholder}
                value={filters[name]}
                onChange={handleFilterChange}
              />

            ))}

            <select
              className="filter-input"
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
              name="sort"
              value={filters.sort}
              onChange={handleFilterChange}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>

            <select
              className="filter-input"
              name="limit"
              value={filters.limit}
              onChange={handleFilterChange}
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
            </select>

          </div>

          {/* TABLE */}
          {loading ? (

            <p>Loading students...</p>

          ) : (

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

                        <td>
                          <strong>{student.name}</strong>
                        </td>

                        <td>{student.email}</td>
                        <td>{student.age}</td>

                        <td>
                          <span className="marks-pill">
                            {student.marks}
                          </span>
                        </td>

                        <td>{student.city}</td>
                        <td>{student.department}</td>

                        {isAdmin && (

                          <td className="actions">

                            <button
                              onClick={() => editStudent(student)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-action"
                              disabled={deletingId === student._id}
                              onClick={() => deleteStudent(student)}
                            >
                              {deletingId === student._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                          </td>

                        )}

                      </tr>

                    ))}

                    {students.length === 0 && (

                      <tr>
                        <td
                          colSpan={isAdmin ? 7 : 6}
                          className="empty-row"
                        >
                          No student records available
                        </td>
                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}
              <div className="pagination">

                <span>
                  Page {page} of {totalPages}
                </span>

                <div>

                  <button
                    className="cancel-btn"
                    disabled={page <= 1}
                    onClick={previousPage}
                  >
                    Previous
                  </button>

                  <button
                    className="cancel-btn"
                    disabled={page >= totalPages}
                    onClick={nextPage}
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
