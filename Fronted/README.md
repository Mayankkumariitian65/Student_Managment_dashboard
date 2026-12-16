# StudentHub Frontend

The React/Vite frontend uses the Express API documented in the repository [README](../README.md).

Run `npm ci` and `npm run dev` from this directory. For local development, set `VITE_API_URL` to the backend base URL or rely on the development-only `http://localhost:5000` fallback.

Production builds require `VITE_API_URL` to point to the deployed HTTPS backend. The Vercel project root is this directory; the build output is `dist`.
