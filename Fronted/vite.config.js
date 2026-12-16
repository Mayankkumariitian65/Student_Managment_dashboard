import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiUrl = env.VITE_API_URL?.trim();

  if (command === "build" && !apiUrl) {
    throw new Error("VITE_API_URL must be configured before building the frontend");
  }

  if (command === "build" && apiUrl) {
    let parsedApiUrl;
    try {
      parsedApiUrl = new URL(apiUrl);
    } catch {
      throw new Error("VITE_API_URL must be an absolute HTTPS backend URL");
    }

    if (
      parsedApiUrl.protocol !== "https:" ||
      ["localhost", "127.0.0.1", "[::1]"].includes(parsedApiUrl.hostname)
    ) {
      throw new Error("VITE_API_URL must point to a deployed HTTPS backend");
    }
  }

  return {
    plugins: [react()]
  };
})
