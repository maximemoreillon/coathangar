# CoatHangar

A self-hosted wardrobe manager: catalogue your garments, photograph them, and assemble them into outfits.

- **Garments** have a type, brand, color, size, quantity, rating, condition and notes. A garment can be a *template* (a generic definition, e.g. "white Oxford shirt") or an *item* (a physical piece). Items can link to a template and inherit its type, brand, color and size; when the template has a value, it wins over the item's own.
- **Outfits** group garments together, with a photo, description and rating.
- Data is per user: each user only sees their own garments, outfits and images.

Built with Next.js (App Router, server actions), Drizzle ORM on PostgreSQL, S3-compatible object storage for images, and Auth.js with a generic OIDC provider.

## Requirements

- Node.js 23 (the version used by the Docker image)
- PostgreSQL
- An S3-compatible object store (MinIO, VersityGW, …) with a bucket already created; the app does not create it
- An OIDC provider, with `<app url>/api/auth/callback/oidc` registered as a redirect URI

## Getting started

```bash
npm install
cp .env.sample .env.local   # then fill it in, see below
npx drizzle-kit push        # create or update the database schema
npm run dev
```

Open http://localhost:3000; you will be redirected to the login page.

### Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | | PostgreSQL connection string |
| `S3_ENDPOINT` | `play.min.io` | Object store host name |
| `S3_PORT` | `9000` | Object store port |
| `S3_USE_SSL` | `true` | Set to `false` for a plain-HTTP store |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | | Object store credentials |
| `S3_BUCKET` | `wardrobe-manager` | Bucket holding images and thumbnails |
| `AUTH_SECRET` | | Secret used by Auth.js to encrypt sessions (`npx auth secret` generates one) |
| `AUTH_OIDC_ISSUER` | | OIDC issuer URL |
| `AUTH_OIDC_CLIENT_ID`, `AUTH_OIDC_CLIENT_SECRET` | | OIDC client credentials |
| `AUTH_USER_ID_CLAIM` | `sub` | Token claim used as the user id that owns data |
| `AUTH_TRUST_HOST` | | Set to `true` behind a reverse proxy |

Changing `AUTH_USER_ID_CLAIM` on an existing instance orphans existing data, since rows are keyed by the claim's value.

## Database schema

The schema lives in `db/schema.ts`. There are no migration files: after changing it, apply it with `npx drizzle-kit push`.

## Maintenance

Regenerate every garment and outfit thumbnail (e.g. after changing thumbnail settings in `lib/images.ts`):

```bash
npx tsx tools/regenerate-thumbnails.ts
```

It reads the same `.env*` files as the app.

## Deployment

The `Dockerfile` builds a standalone Next.js image listening on port 3000.

Pushes to `master` run the GitLab pipeline in `.gitlab-ci.yml`, which builds and pushes the image to Docker Hub, then applies `kubernetes_manifest.yml` (after `envsubst`) to the cluster. Secrets are injected from Vault; non-secret settings are set in the manifest. The schema is not pushed automatically: run `npx drizzle-kit push` against the production database when `db/schema.ts` changes.
