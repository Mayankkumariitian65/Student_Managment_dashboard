require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");

const app = express();

function getAllowedOrigins() {
  const configuredOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV !== "production") {
    configuredOrigins.push("http://localhost:5173", "http://127.0.0.1:5173");
  }

  return [...new Set(configuredOrigins.map((origin) => new URL(origin).origin))];
}

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || getAllowedOrigins().includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Student Management System API is running!"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({ success: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found"
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body"
    });
  }

  if (error.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request body is too large"
    });
  }

  console.error("Request failed:", error.name || "Error");
  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

function validateEnvironment() {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter(
    (name) => !process.env[name]?.trim()
  );

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes");
  }

  if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_URL?.trim()) {
    throw new Error("FRONTEND_URL is required in production");
  }

  for (const origin of (process.env.FRONTEND_URL || "").split(",").map((value) => value.trim()).filter(Boolean)) {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("FRONTEND_URL must contain valid HTTP(S) origins");
    }

    if (
      !["http:", "https:"].includes(parsedOrigin.protocol) ||
      parsedOrigin.origin !== origin.replace(/\/$/, "") ||
      (process.env.NODE_ENV === "production" &&
        ["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedOrigin.hostname))
    ) {
      throw new Error("FRONTEND_URL must contain trusted origins without paths");
    }
  }

  const port = process.env.PORT;
  if (port !== undefined && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
}

async function startServer() {
  validateEnvironment();
  await connectDB();

  const port = Number(process.env.PORT || 5000);
  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    server.once("listening", () => {
      console.log(`Backend listening on port ${port}`);
      resolve(server);
    });
    server.once("error", reject);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    const safeConfigurationError = [
      "Missing required environment variables:",
      "JWT_SECRET must",
      "FRONTEND_URL is required in production",
      "FRONTEND_URL must",
      "PORT must"
    ].some((prefix) => error.message.startsWith(prefix));
    console.error(
      "Server startup failed:",
      safeConfigurationError
        ? error.message
        : "Database or HTTP server startup failed; check PORT, MONGO_URI and Atlas network access."
    );
    process.exitCode = 1;
  });
}

module.exports = { app, startServer, validateEnvironment };
