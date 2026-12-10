# amscreasion

Helm chart for the AMS Crea'sion print shop management system, on the same cluster as `jhmotors`.

| What | Where |
|---|---|
| Image | `wilsondevjoseph/ams-creation:<short sha>-prod`, built and pushed by the `ams-creation-app` GitHub Actions workflow on every push to `main` (amd64 + arm64) |
| URL | https://amscreasion.129.221.130.165.nip.io |
| Namespace | `amscreasion` |
| Database | Postgres 16+, via `DATABASE_URL` in the `amscreasion-secrets` Secret |

The container applies database migrations itself on start (`pnpm db:migrate`, with an advisory lock), then
starts the app. Background jobs (password-reset emails, nightly housekeeping) run in the same pod (`RUN_WORKER=1`).

Secrets are never in this repository. They're created once on the cluster with `kubectl`.

## First install

**1. A database and user.** On the Postgres server (the one jhmotors uses, or another), as an admin:

```sql
create user amscreasion with password '<a long random password>';
create database amscreasiondb owner amscreasion;
```

The app needs Postgres 16+ and creates its own tables (it uses `gen_random_uuid()`, built in since Postgres 13).

**2. The namespace and secrets.**

```sh
kubectl create namespace amscreasion

kubectl -n amscreasion create secret generic amscreasion-secrets \
  --from-literal=DATABASE_URL='postgres://amscreasion:<password>@10.0.0.18:5432/amscreasiondb?sslmode=disable' \
  --from-literal=RESEND_API_KEY='<optional: Resend key for password-reset emails>'

# Only if the Docker Hub repository is private:
kubectl -n amscreasion create secret docker-registry amscreasion-pull-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=wilsondevjoseph \
  --docker-password='<Docker Hub access token>'
```

URL-encode special characters in the password inside `DATABASE_URL` (`@` → `%40`, `:` → `%3A`, `/` → `%2F`, `%` → `%25`).

**3. The image tag.** After the workflow's first run on `main`, put its tag (`<short sha>-prod`, shown in the
Actions log and on Docker Hub) in `values-prod.yaml` as `image.tag`.

**4. Install.**

```sh
helm upgrade --install amscreasion ./amscreasion -n amscreasion -f amscreasion/values-prod.yaml
kubectl -n amscreasion rollout status deploy/amscreasion
```

**5. The shop and its owner** (once, on the fresh database):

```sh
kubectl -n amscreasion exec deploy/amscreasion -- pnpm setup:shop "AMS Crea'sion" owner "Owner Full Name" owner@example.com
```

It prints a temporary password; the owner chooses their own at first sign-in. Never run `pnpm db:seed` here:
it's demo data and wipes the database.

## Updating

Push to `main` in the app repository → the workflow pushes a new `<sha>-prod` image → set `image.tag` in
`values-prod.yaml` → `helm upgrade --install …` as above. Migrations run when the new pod starts; if one fails,
the pod doesn't become ready and the old one keeps serving.

## Settings (values-prod.yaml → `config`)

| Key | Meaning |
|---|---|
| `DATABASE_SSL` | `disable` on the private network; `require` for a managed Postgres over the internet |
| `DATABASE_POOL_MAX` | Postgres connections per pod |
| `RUN_WORKER` | `1` runs background jobs in the web pod (right for one replica) |
| `TRUST_PROXY_HOPS` | Proxies in front of the app; `1` for the nginx ingress. Used for sign-in rate limits by IP |
| `EMAIL_FROM` | Sender of password-reset emails (needs `RESEND_API_KEY` in the Secret) |

`APP_URL` is set from `host.name`. Optional legal-page settings (`LEGAL_ENTITY_NAME`, `LEGAL_ADDRESS`,
`LEGAL_TIN`, `SUPPORT_EMAIL`, …) can be added under `config` too.

## Checking it

```sh
kubectl -n amscreasion get pods
kubectl -n amscreasion logs deploy/amscreasion          # migrations, then "[inktill] integrations"
curl -s https://amscreasion.129.221.130.165.nip.io/api/health
```
