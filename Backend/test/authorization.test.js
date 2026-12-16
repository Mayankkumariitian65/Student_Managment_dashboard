const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const secret = "authorization-test-secret";
process.env.JWT_SECRET = secret;

const { app } = require("../server");
let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

function tokenFor(role) {
  return jwt.sign({ id: "0123456789abcdef01234567", role }, secret);
}

test("student tokens are rejected by admin-only routes", async () => {
  const response = await fetch(`${baseUrl}/api/auth/admin-test`, {
    headers: { Authorization: `Bearer ${tokenFor("student")}` }
  });

  assert.equal(response.status, 403);
});

test("admin tokens can access admin-only routes", async () => {
  const response = await fetch(`${baseUrl}/api/auth/admin-test`, {
    headers: { Authorization: `Bearer ${tokenFor("admin")}` }
  });

  assert.equal(response.status, 200);
});

test("students cannot create or modify student records", async () => {
  const response = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenFor("student")}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name: "Student",
      email: "student@example.com",
      age: 20,
      marks: 80,
      city: "London",
      department: "Math"
    })
  });

  assert.equal(response.status, 403);
});

test("student list endpoint requires authentication", async () => {
  const response = await fetch(`${baseUrl}/api/students`);
  assert.equal(response.status, 401);
});

test("student endpoints reject malformed object IDs", async () => {
  const response = await fetch(`${baseUrl}/api/students/not-an-id`, {
    headers: { Authorization: `Bearer ${tokenFor("student")}` }
  });

  assert.equal(response.status, 400);
});
