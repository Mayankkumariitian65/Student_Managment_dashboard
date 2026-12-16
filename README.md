# Student Management Dashboard

MERN application with a Vite/React frontend and an Express/MongoDB API.

## Run locally

1. Configure `Backend/.env` with `MONGO_URI` and `JWT_SECRET`. `PORT` is optional and defaults to `5000`.
2. In one terminal, run:

   ```powershell
   cd Backend
   npm ci
   npm run dev
   ```

3. In `Fronted/.env.local`, set `VITE_API_URL=http://localhost:5000`.
4. In another terminal, run:

   ```powershell
   cd Fronted
   npm ci
   npm run dev
   ```

Public registration creates student accounts only. To provision the first admin, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the backend environment, run `npm run create-admin` from `Backend`, then remove those one-time variables. The script does not use a built-in account or password.

## Deploy

### Render API

Deploy using the repository's `render.yaml` blueprint. It sets `Backend` as the service root and uses `npm ci` / `npm start`. Configure:

- `MONGO_URI`: MongoDB Atlas connection string for a database user with the required database access.
- `JWT_SECRET`: a private, randomly generated signing secret of at least 32 bytes. Never use a `VITE_` prefix.
- `FRONTEND_URL`: exact deployed frontend origin, such as `https://your-app.vercel.app` (no path). Comma-separate any additional trusted origins.
- `NODE_ENV`: `production` (set by the blueprint).
- `PORT`: optional; Render supplies this automatically.

Use the `/health` endpoint for service health checks. Configure Atlas Network Access to permit the Render service's outbound IPs according to your deployment's networking settings.

### Vercel frontend

Import the repository and set the Vercel project root to `Fronted`. Use `npm run build` and `dist` as the output directory. Set this environment variable for every deployment environment:

- `VITE_API_URL`: the Render service base URL, for example `https://your-api.onrender.com` (the frontend adds `/api`). Do not include secrets or point production at localhost.

`Fronted/vercel.json` sends client-side routes back to the SPA entry point.

## Checks

Run backend tests and syntax checks from `Backend`:

```powershell
npm test
Get-ChildItem -Recurse -Filter *.js | Where-Object { $_.FullName -notmatch '\\node_modules\\' } | ForEach-Object { node --check $_.FullName }
```

Run frontend validation from `Fronted`:

```powershell
npm run lint
npm run build
```

For a production build, configure `VITE_API_URL` with the actual deployed HTTPS API URL first. Localhost is intentionally rejected by production builds.

The backend tests cover input normalization, allowed fields, filters, and pagination. End-to-end authentication and CRUD checks require a configured MongoDB database and valid admin/student accounts.
