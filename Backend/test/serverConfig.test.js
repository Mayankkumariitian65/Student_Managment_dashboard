const test = require("node:test");
const assert = require("node:assert/strict");
const { validateEnvironment } = require("../server");

const variableNames = ["NODE_ENV", "MONGO_URI", "JWT_SECRET", "FRONTEND_URL", "PORT"];

function withProductionEnvironment(overrides, callback) {
  const originalValues = Object.fromEntries(
    variableNames.map((name) => [name, process.env[name]])
  );
  Object.assign(process.env, {
    NODE_ENV: "production",
    MONGO_URI: "mongodb://example.invalid/student-dashboard",
    JWT_SECRET: "a".repeat(32),
    FRONTEND_URL: "https://dashboard.example"
  }, overrides);

  try {
    callback();
  } finally {
    for (const name of variableNames) {
      if (originalValues[name] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = originalValues[name];
      }
    }
  }
}

test("accepts required production configuration", () => {
  withProductionEnvironment({}, () => assert.doesNotThrow(validateEnvironment));
});

test("requires a strong JWT secret and an explicit production frontend origin", () => {
  withProductionEnvironment({ JWT_SECRET: "short" }, () => {
    assert.throws(validateEnvironment, /JWT_SECRET must be at least 32 bytes/);
  });
  withProductionEnvironment({ FRONTEND_URL: "" }, () => {
    assert.throws(validateEnvironment, /FRONTEND_URL is required in production/);
  });
});

test("rejects localhost as a production frontend origin", () => {
  withProductionEnvironment({ FRONTEND_URL: "http://localhost:5173" }, () => {
    assert.throws(validateEnvironment, /FRONTEND_URL must contain trusted origins/);
  });
});
