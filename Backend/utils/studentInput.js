const studentFields = ["name", "email", "age", "marks", "city", "department"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sortableFields = ["name", "email", "age", "marks", "city", "department", "createdAt"];

class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputError";
    this.statusCode = 400;
  }
}

function requireString(value, field, maxLength) {
  if (typeof value !== "string") {
    throw new InputError(`${field} must be a string`);
  }

  const cleaned = value.trim();
  if (!cleaned || cleaned.length > maxLength) {
    throw new InputError(`${field} is required and must be at most ${maxLength} characters`);
  }

  return cleaned;
}

function parseNumber(value, field, min, max, integer = false) {
  if (value === "" || value === null || typeof value === "boolean") {
    throw new InputError(`${field} must be a valid number`);
  }

  const number = Number(value);
  if (
    !Number.isFinite(number) ||
    number < min ||
    number > max ||
    (integer && !Number.isInteger(number))
  ) {
    throw new InputError(`${field} must be between ${min} and ${max}`);
  }

  return number;
}

function sanitizeStudentInput(input, partial = false) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new InputError("Request body must be an object");
  }

  const keys = Object.keys(input);
  const unknownFields = keys.filter((key) => !studentFields.includes(key));
  if (unknownFields.length) {
    throw new InputError("Request contains unsupported student fields");
  }

  if (!partial && studentFields.some((field) => !Object.prototype.hasOwnProperty.call(input, field))) {
    throw new InputError("All student fields are required");
  }

  if (partial && keys.length === 0) {
    throw new InputError("At least one student field must be provided");
  }

  const result = {};
  for (const field of keys) {
    if (field === "name" || field === "city" || field === "department") {
      result[field] = requireString(input[field], field, 100);
    } else if (field === "email") {
      const email = requireString(input[field], field, 254).toLowerCase();
      if (!emailPattern.test(email)) {
        throw new InputError("Please provide a valid email address");
      }
      result.email = email;
    } else if (field === "age") {
      result.age = parseNumber(input.age, "age", 1, 120, true);
    } else if (field === "marks") {
      result.marks = parseNumber(input.marks, "marks", 0, 100);
    }
  }

  return result;
}

function readQueryText(value, field) {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string" || value.trim().length > 100) {
    throw new InputError(`${field} must be a string of at most 100 characters`);
  }
  return value.trim();
}

function readQueryNumber(value, field, min, max) {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string" || !/^-?\d+(\.\d+)?$/.test(value)) {
    throw new InputError(`${field} must be a valid number`);
  }
  return parseNumber(value, field, min, max);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildStudentQueryOptions(params) {
  const pageText = readQueryText(params.page, "page");
  const limitText = readQueryText(params.limit, "limit");
  const page = pageText === undefined ? 1 : Number(pageText);
  const limit = limitText === undefined ? 10 : Number(limitText);

  if (!Number.isSafeInteger(page) || page < 1) {
    throw new InputError("page must be a positive integer");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new InputError("limit must be an integer between 1 and 100");
  }

  const q = readQueryText(params.q, "q");
  const city = readQueryText(params.city, "city");
  const department = readQueryText(params.department, "department");
  const minAge = readQueryNumber(params.minAge, "minAge", 1, 120);
  const maxAge = readQueryNumber(params.maxAge, "maxAge", 1, 120);
  const minMarks = readQueryNumber(params.minMarks, "minMarks", 0, 100);
  const maxMarks = readQueryNumber(params.maxMarks, "maxMarks", 0, 100);

  if (minAge !== undefined && maxAge !== undefined && minAge > maxAge) {
    throw new InputError("minAge cannot be greater than maxAge");
  }
  if (minMarks !== undefined && maxMarks !== undefined && minMarks > maxMarks) {
    throw new InputError("minMarks cannot be greater than maxMarks");
  }

  const sortBy = readQueryText(params.sortBy, "sortBy");
  const sort = readQueryText(params.sort, "sort");
  const direction = sort === undefined ? "desc" : sort.toLowerCase();
  const effectiveSortBy = sortBy || (sort === undefined ? "createdAt" : "marks");

  if (!sortableFields.includes(effectiveSortBy)) {
    throw new InputError("sortBy is not supported");
  }
  if (!["asc", "desc"].includes(direction)) {
    throw new InputError("sort must be asc or desc");
  }

  const filter = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = ["name", "email", "city", "department"].map((field) => ({
      [field]: pattern
    }));
  }
  if (city) filter.city = new RegExp(escapeRegex(city), "i");
  if (department) filter.department = new RegExp(escapeRegex(department), "i");
  if (minAge !== undefined || maxAge !== undefined) {
    filter.age = {};
    if (minAge !== undefined) filter.age.$gte = minAge;
    if (maxAge !== undefined) filter.age.$lte = maxAge;
  }
  if (minMarks !== undefined || maxMarks !== undefined) {
    filter.marks = {};
    if (minMarks !== undefined) filter.marks.$gte = minMarks;
    if (maxMarks !== undefined) filter.marks.$lte = maxMarks;
  }

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) {
    throw new InputError("page is too large");
  }

  return {
    filter,
    page,
    limit,
    skip,
    sort: { [effectiveSortBy]: direction === "asc" ? 1 : -1, _id: 1 }
  };
}

module.exports = {
  InputError,
  sanitizeStudentInput,
  buildStudentQueryOptions
};
