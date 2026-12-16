const test = require("node:test");
const assert = require("node:assert/strict");
const {
  InputError,
  sanitizeStudentInput,
  buildStudentQueryOptions
} = require("../utils/studentInput");

const validStudent = {
  name: " Ada Lovelace ",
  email: " ADA@example.com ",
  age: "20",
  marks: "95.5",
  city: "London",
  department: "Mathematics"
};

test("sanitizes and normalizes student fields", () => {
  assert.deepEqual(sanitizeStudentInput(validStudent), {
    name: "Ada Lovelace",
    email: "ada@example.com",
    age: 20,
    marks: 95.5,
    city: "London",
    department: "Mathematics"
  });
});

test("allows only valid fields in partial updates", () => {
  assert.deepEqual(sanitizeStudentInput({ marks: "60" }, true), { marks: 60 });
  assert.throws(() => sanitizeStudentInput({}, true), InputError);
});

test("rejects unsupported fields and invalid student values", () => {
  assert.throws(
    () => sanitizeStudentInput({ ...validStudent, role: "admin" }),
    InputError
  );
  assert.throws(
    () => sanitizeStudentInput({ ...validStudent, marks: "101" }),
    InputError
  );
  assert.throws(
    () => sanitizeStudentInput({ ...validStudent, email: "not-an-email" }),
    InputError
  );
});

test("builds safe search, filter, pagination, and sorting options", () => {
  const options = buildStudentQueryOptions({
    q: "ada.*",
    city: "London",
    minAge: "18",
    maxAge: "25",
    minMarks: "70",
    sortBy: "name",
    sort: "asc",
    page: "2",
    limit: "5"
  });

  assert.equal(options.page, 2);
  assert.equal(options.limit, 5);
  assert.equal(options.skip, 5);
  assert.deepEqual(options.sort, { name: 1, _id: 1 });
  assert.equal(options.filter.age.$gte, 18);
  assert.equal(options.filter.age.$lte, 25);
  assert.equal(options.filter.marks.$gte, 70);
  assert.equal(options.filter.city.test("London"), true);
  assert.equal(options.filter.$or[0].name.test("ada.*"), true);
  assert.equal(options.filter.$or[0].name.test("adaZZ"), false);
});

test("rejects invalid pagination and reversed filter ranges", () => {
  assert.throws(() => buildStudentQueryOptions({ page: "0" }), InputError);
  assert.throws(() => buildStudentQueryOptions({ limit: "101" }), InputError);
  assert.throws(
    () => buildStudentQueryOptions({ minAge: "30", maxAge: "18" }),
    InputError
  );
});
