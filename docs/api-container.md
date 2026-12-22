# Express API container

The root Dockerfile runs only `apps/api/src/server.js`, using Node 24 and
`npm start -w apps/api`. It includes shared modules and the read-only SQLite
snapshot, runs as the unprivileged `node` user, and excludes frontend output,
local uploads, Git metadata and environment files from the build context.

`load-env.js` already treats `.env` as optional. Keep the npm startup command:
the host supplies production environment variables without a bundled file.

## Build and smoke test

From the repository root, with Docker running:

```sh
docker build --platform linux/amd64 -t gvksportss-api:local .
docker run --rm --name gvksportss-api -p 3000:3000 --env-file .env -e APP_ORIGIN=https://gvksportss.amplify.app gvksportss-api:local
```

The env file stays on the host; Docker injects its values at runtime. Use rotated
credentials. Prefer a dedicated API-only env file that contains no unrelated
database tokens or administrator bootstrap password.

In another terminal:

```sh
curl http://localhost:3000/api/health
curl http://localhost:3000/api/catalog/pages
```

For full functionality, health must report `ok: true`, `database: "mongodb"` and
`readOnly: false`. With SQLite fallback enabled, health can return HTTP 200 while
login and writes are unavailable. The Docker health check confirms HTTP service
availability; it does not guarantee MongoDB readiness.

## Production service settings

Use this image in your separately provisioned container service. Configure port
3000 and the HTTP health path `/api/health`. Supply these values at runtime:

| Variable                      | Value                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                    | `production`                                                                                       |
| `PORT`                        | `3000`                                                                                             |
| `APP_ORIGIN`                  | Exact frontend origin, currently `https://gvksportss.amplify.app`, without a trailing slash        |
| `MONGODB_URI`                 | Secret containing the complete MongoDB connection URI                                              |
| `MONGODB_DATABASE`            | Your database name                                                                                 |
| `MONGODB_RESOURCE_COLLECTION` | Your existing resource collection name                                                             |
| `MONGODB_AUTO_SETUP`          | Match your migration/index setup policy                                                            |
| `SQLITE_FALLBACK`             | `true` for read-only snapshot availability, or `false` to fail startup when MongoDB is unavailable |
| `SESSION_COOKIE_SAME_SITE`    | `none` only when using separate sites over HTTPS; otherwise leave at `lax`                         |

The application connects using `MONGODB_URI`. Supplying only
`MONGODB_USERNAME` and `MONGODB_PASSWORD` does not construct a URI for it.
Reference a Secrets Manager secret for the URI; grant the task execution role
access to that secret and its KMS key if applicable. Provision administrators
separately using the existing trusted provisioning command, rather than leaving
an administrator password in the long-running service.

MongoDB Atlas must allow the service's outbound network path. Plan stable egress
or private connectivity before deployment. Uploaded images use MongoDB GridFS,
so they do not depend on persistent container disk.

After the API's public HTTPS endpoint works, set the Amplify frontend's build
variable `VITE_API_URL=https://<confirmed-api-host>/api` and rebuild. The managed
Amplify backend URL is not the Express container endpoint. Prefer custom
frontend/API subdomains under one parent site for reliable session cookies.

Image publishing, AWS service creation, DNS changes and production deployment
are separate steps; adding these files performs none of them.
