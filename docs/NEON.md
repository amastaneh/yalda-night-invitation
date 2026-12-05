# PostgreSQL on Neon

The project name is **yalda-night-invitation**, matching GitHub and Vercel. Project ID: `solitary-frost-86413616`. The production branch is `production`; isolated automated tests use `codex/neon-migration`.

## Runtime and cost

- Keep the organization on **Free**. Do not upgrade or enable paid services to work around quota exhaustion.
- Production compute is fixed at **0.25 CU** and automatically suspends after **5 minutes** of inactivity. No keep-alive queries, polling, replicas, Functions, AI Gateway, Auth service or object storage are required.
- Free limits can suspend access until allowances reset. This is not unlimited hosting. Current plan details: <https://neon.com/pricing>.
- Next.js route handlers connect through a pooled `DATABASE_URL`, using `pg` with a maximum of three connections, a five-second idle timeout and Vercel's pool lifecycle integration.
- The database is never accessed directly by browser code. Both localhost and production use the server database API. The host’s local environment uses the same production database to show the same records. There is no memory-preview or GitHub fallback.

## Server environment

Set these in `apps/web/.env.local` for local database testing and in Vercel **Production** for the real site:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@YOUR-ENDPOINT-pooler.REGION.aws.neon.tech/yalda?sslmode=verify-full
HOST_ADMIN_PASSWORD=choose-a-private-password-at-least-12-characters
```

Never put either value in `NEXT_PUBLIC_*`, commit it, or paste it into an issue. The host’s local app may use the production URL to manage the same records. Automated tests must override this with a separate Neon test branch. Use a direct, unpooled connection for schema migrations; the migration script removes the pooler suffix from its supplied connection.

## Data model

| Table                  | Purpose                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `party_families`       | Numeric IDs, stable six-digit invitation codes, optional legacy aliases, active state, revision and RSVP submission time |
| `party_members`        | Stable numeric member IDs, family relationship, order, names and individual attendance                                   |
| `party_gift_options`   | Gift IDs and capacities: dessert 5, pastry 4, gift cards 20, pin 1                                                       |
| `party_family_gifts`   | Unique family/gift choices, dessert or pastry detail, update time                                                        |
| `party_vehicles`       | One vehicle per family: combined brand/model, color and plate                                                            |
| `party_daily_fortunes` | One fortune per family per Toronto calendar date                                                                         |
| `party_migrations`     | Import marker and original GitHub data commit                                                                            |

Foreign keys preserve relationships. Gift triggers enforce capacity and at most two choices. Writes acquire the same transaction-scoped advisory lock before reading capacity, so competing requests cannot take the final slot twice. A stale RSVP or host form revision is rejected instead of replacing newer information.

Archiving disables an invitation and excludes its gift reservations from active capacity; it preserves the records. Reactivation fails if it would overbook a gift. When everyone declines, the vehicle request is removed. Gift selection remains independent of attendance. Host edits preserve member IDs and existing invitation codes.

## Import existing responses

1. Test the migration on a separate Neon branch first. Keep all credentials and snapshots in ignored files.
2. Fetch `origin/codex/party-data` and save its `data/responses.json` into `work/private-data/github-responses-snapshot.json`.
3. Supply the existing `PARTY_DATA_ENCRYPTION_KEY` in the environment or the ignored web env file. The importer decrypts the source in memory.
4. Save the target connection string to an ignored file, then run:

```sh
pnpm exec tsx scripts/neon-migrate.ts work/private-data/target-neon-url.txt work/private-data/legacy-roster.json
```

The second argument is an explicitly supplied private JSON archive containing the old family names, member names, invitation codes and optional legacy IDs. Keep it outside Git under the ignored `work/private-data/` directory. There is no committed roster or default import source. The script validates that archive before connecting, applies `packages/party/migrations/001-neon.sql`, imports families, members, attendance, choices, vehicles and the retained daily fortune inside one transaction, checks counts and commits only after verification. It refuses to import twice over existing data. The JSON adapter did not track an independent RSVP timestamp, so historical submission times are not invented. This one-time importer must not be run as part of deployment or normal startup.

Before switching Vercel, fetch the GitHub data branch again and compare its commit with `party_migrations.source_sha`. If it changed after import, reconcile those changes first. Keep the old data branch and encryption key for rollback. Do not enable two writable stores at once or restore the old store after new database writes without reconciling them.

After configuring the two production variables, deploy the new application and verify an invitation plus host login against the production deployment. A failed database request must show an error; it must never silently switch to an empty local roster or a different store.

## Schema updates

Vehicle registration has three fields: combined brand/model in `brand`, `color` and `plate`. There is no separate model column. Existing brand and model values are merged before the old column is removed; plates and family links are preserved.

For an existing installation, test migrations on the isolated Neon branch first. Run `pnpm exec tsx scripts/neon-schema.ts <private-url-file> 002` before deploying the three-field app, then run the same command with `003` after deployment. The runner uses a direct connection, the shared transaction lock, migration markers and an ignored private backup. The old GitHub import is only for a fresh database and must never be rerun over live guest data.

## Host management

Use `/admin/`; the former host URL redirects there. Enter the private host password; the server issues an eight-hour HttpOnly, SameSite=Strict cookie, Secure over HTTPS. Both host reads and writes require this session when Neon is active. The invitation code is not an admin credential.

The host can add families, add/remove/rename members, change attendance, correct gift choices or vehicle details, and deactivate invitations. New invitation routes work immediately without a code deployment. Neon is the only source of real family names and invitation codes. The former committed roster has been removed; automated fixtures are entirely synthetic and never seed production.

Apply schema migration `004` before running the app with reserved parking numbers. Each family can have one optional positive integer assignment stored in `party_families`, available in the host overview and editor and in that family's invitation.

## Agent tooling

- Official `neon` and `neon-postgres` skills are installed in `.agents/skills/` and pinned in `skills-lock.json`.
- Project-scoped OAuth MCP configuration is in `.codex/config.toml`, pinned to this Neon project. It contains no API key. Existing global Codex configuration and other MCP servers are preserved.
- `neon skills status` checks the installed skills. `codex mcp get Neon` checks the server registration. The server may require OAuth sign-in when first loaded by Codex.
- `.neon` is ignored and stores only local project/branch context. Link/checkout use `--no-env-pull` to avoid replacing existing secrets. Credentials are pulled separately into ignored files.

## Verification

`tests/unit/neon.test.ts` uses an embedded PostgreSQL instance (PGlite) and the actual migration SQL to test imports, stable IDs, capacity, attendance, stale revisions, parking cleanup, archival and host sessions.

`tests/e2e/neon-admin.spec.ts` is an explicit opt-in integration journey (`NEON_E2E=1`) against a separate Neon development branch. It creates a temporary family, edits it, verifies the new invitation and removes only that temporary record in cleanup. It refuses the known production endpoint. The normal roster browser fixtures still intercept guest requests and never write production data.
