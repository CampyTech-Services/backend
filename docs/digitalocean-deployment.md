# DigitalOcean Deployment

This backend is prepared for DigitalOcean App Platform using the root `Dockerfile`.

## What DigitalOcean Runs

- Build: `pnpm install --frozen-lockfile`, `pnpm run build`
- Runtime: `node dist/src/main.js`
- Health check: `GET /health`
- Database migrations: `pnpm run db:migrate:deploy` as a pre-deploy job

DigitalOcean App Platform uses a root `Dockerfile` automatically when one is present, or you can point to it with `dockerfile_path: Dockerfile` in an app spec.

## Required Environment Variables

Set these as App Platform runtime variables:

| Key              | Notes                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`       | Use `production`.                                                                                                                       |
| `PORT`           | Use `3000` when deploying with this Dockerfile. The app also respects DigitalOcean's injected `PORT`.                                   |
| `DATABASE_URL`   | Use your DigitalOcean PostgreSQL connection string. Prefer `${campytech-db.DATABASE_PRIVATE_URL}` when using the app spec and same VPC. |
| `JWT_SECRET`     | Use a long random secret and mark it encrypted/secret.                                                                                  |
| `JWT_EXPIRES_IN` | Example: `1h`.                                                                                                                          |
| `REDIS_URL`      | Prefer this for DigitalOcean Redis/Valkey. If not using a URL, set `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, and `REDIS_DB`.        |
| `TOKEN_TTL`      | Token cache/JWT TTL in seconds. Default is `1800`.                                                                                      |
| `SENTRY_DSN`     | Optional.                                                                                                                               |

## Deploy With the Control Panel

1. Push this repository to GitHub or GitLab.
2. In DigitalOcean, create an App Platform app from that repo.
3. Confirm the service uses the root `Dockerfile`.
4. Set the HTTP port to `3000`.
5. Add the runtime environment variables above. Encrypt `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, and `SENTRY_DSN`.
6. Configure the health check path as `/health`.
7. Add a pre-deploy job from the same repo/Dockerfile with this run command:

```bash
pnpm run db:migrate:deploy
```

The pre-deploy job runs Prisma migrations before the new service deployment receives traffic.

## Deploy With an App Spec

Use `.do/app.yaml.example` as the starting point:

1. Copy it to `.do/app.yaml`.
2. Replace `your-github-user/your-repo`.
3. Replace `JWT_SECRET`.
4. Adjust region, instance size, and database versions if needed.
5. Create or update the app:

```bash
doctl apps create --spec .do/app.yaml
```

For updates to an existing app:

```bash
doctl apps update <app-id> --spec .do/app.yaml
```

## Deploy to a DigitalOcean Droplet

This repository now includes `docker-compose.prod.yml` and a GitHub Actions workflow at `.github/workflows/deploy.yml` for Droplet deployment.

### Droplet setup

1. Create a Droplet with Docker installed.
2. Place your production `.env` file at the deployment path.
3. Make sure the Droplet can access GitHub using a deploy token or SSH key.

### GitHub Actions secrets

Set these secrets in GitHub:

- `DROPLET_HOST`
- `DROPLET_USER`
- `DROPLET_SSH_PORT` (optional, default `22`)
- `DROPLET_SSH_KEY`
- `GITHUB_REPOSITORY_TOKEN`
- `REMOTE_APP_PATH`

The workflow will:

1. run tests on `main`
2. SSH into the Droplet
3. pull the latest code
4. run `bash scripts/deploy-droplet.sh`

### Manual Droplet deployment

If you want to deploy manually on the Droplet:

```bash
cd /path/to/deployed/repo
bash scripts/deploy-droplet.sh
```

The script now validates that a `.env` file exists, rebuilds the production service, and runs Prisma migrations using the deployed container.

## Local Container Smoke Test

```bash
docker build -t campytech-backend .
docker run --env-file .env -p 3000:3000 campytech-backend
```

Then open:

```bash
curl http://localhost:3000/health
```

## Useful Commands

```bash
pnpm run db:generate
pnpm run db:migrate:dev
pnpm run db:migrate:deploy
pnpm run build
pnpm run start:prod
```

References:

- DigitalOcean Node.js buildpack docs: https://docs.digitalocean.com/products/app-platform/reference/buildpacks/nodejs/
- DigitalOcean Dockerfile build docs: https://docs.digitalocean.com/products/app-platform/reference/dockerfile/
- DigitalOcean health check docs: https://docs.digitalocean.com/products/app-platform/how-to/manage-health-checks/
- DigitalOcean environment variable docs: https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/
- DigitalOcean deployment job docs: https://docs.digitalocean.com/products/app-platform/how-to/manage-jobs/
