<div align="center">

# یلدا · Yalda Together

**A Persian invitation for the longest night of the year.**

Family RSVP · Playful gift cards · A daily Hafez ritual

[![Quality](https://github.com/amastaneh/yalda-night-invitation/actions/workflows/ci.yml/badge.svg)](https://github.com/amastaneh/yalda-night-invitation/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-172b24?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Persian RTL](https://img.shields.io/badge/Persian-RTL-e3c68a?labelColor=28493c)

[Live website](https://yalda-night-invitation.vercel.app/) · [Setup guide](docs/NEON.md) · [Asset sources](docs/ASSETS.md)

</div>

![A candlelit Yalda table, with animated flames, tea steam and snow outside](docs/screenshots/yalda-table.png)

> بیرون، برف. اینجا، یلدا.
>
> An invitation should feel like a welcome. This one brings together a winter table, individual guest responses, optional contributions and a little poetry to return to tomorrow.

## The experience

| A little detail                   | What it does                                                                                                                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A living Yalda table**          | Snow, candle flames and tea steam animate over a single photograph.                                                                                                                    |
| **An invitation for each family** | A short link opens the right household; every person answers directly by name.                                                                                                         |
| **Gift cards that turn over**     | Explore a dessert, pastry, gift card or pin. Choices are optional, limited to two per family, and share real capacity limits.                                                          |
| **A daily moment with Hafez**     | Browse the book, make an intention and reveal a couplet with light, page motion and a short sound effect. The same family receives the same fortune throughout a Toronto calendar day. |
| **The practical details**         | Persian and Gregorian dates, local time, directions and calendar downloads. Optional vehicle details help arrange parking.                                                             |
| **A host workspace**              | Filter attendance, view contributions and parking, and sign in to add families or edit members and their choices.                                                                      |

![Four interactive contribution cards on the desktop invitation](docs/screenshots/gift-cards.png)

<div align="center">
<img src="docs/screenshots/mobile-fortune.png" width="300" alt="A Hafez couplet revealed on a phone, with readable Persian typography" />
</div>

_Screenshots show the interface without guest names, invitation links, contact details or vehicle records._

## Music · موسیقی دورهمی

| آهنگ        | خواننده / آهنگ‌ساز |
| ----------- | ------------------ |
| خونهٔ ما     | مرجان فرساد        |
| خواب پاییزی | فریبرز لاچینی      |
| خانوم یلدا  | بابک افرا          |
| شب طولانی   | علی مولایی         |
| فال خوش     | امیر عظیمی         |

Playback starts with a random track at **20% volume**. Each recording plays once per shuffled cycle before a new order starts, without an immediate repeat. Guests can mute or skip with the small player controls. Playback may require a first tap, depending on the browser. See [asset sources](docs/ASSETS.md) for recording provenance.

## Run it locally

Use **Node.js 24** and **pnpm 10.28.0**.

```sh
pnpm install
pnpm reset
pnpm dev
```

Open `http://127.0.0.1:3000`. To preview a family invitation, use `/invite/<slug>/` with an existing invitation code from the host dashboard. Real families and their codes are stored only in Neon; no guest roster is bundled with the application.

If a previous run is still listening, run `pnpm reset` before `pnpm dev`. Reset stops the processes listening on ports 3000 and 8787, including any other app using either port.

**Local and production use the same PostgreSQL API and persistent records.** Configure `DATABASE_URL` and `HOST_ADMIN_PASSWORD` in `apps/web/.env.local`. For the host’s normal local workflow, use the same production database URL so attendance, gifts and parking match the live site. Automated integration tests explicitly override this with an isolated Neon branch. See the [Neon setup guide](docs/NEON.md).

## Make it your gathering

Fixed content lives in small configuration files:

| File                                                           | Edit it to change                                      |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| [`config/event.json`](config/event.json)                       | Event title, date, venue, hosts and feature switches   |
| [`config/venue-links.json`](config/venue-links.json)           | Building and parking directions                        |
| [`config/hosting.json`](config/hosting.json)                   | Site URL and the host viewing path                     |
| [`packages/shared/src/party.ts`](packages/shared/src/party.ts) | Gift types, capacities, suggestions and Hafez couplets |

With Neon configured, the host workspace manages families, member names, attendance, gifts and parking. New six-digit invitation links work immediately without another deployment. Existing invitation codes stay fixed when names change. RSVP works independently of gifts.

## Production storage

The Next.js app deploys on **Vercel**. With `DATABASE_URL` configured, the server-only `/api/party` route uses **PostgreSQL on Neon**, through a pooled `pg` connection attached to Vercel's function lifecycle. Transactions serialize party mutations and database triggers enforce shared gift capacity and the two-gift limit. The host workspace uses a private password and an expiring HttpOnly session cookie.

```mermaid
flowchart LR
    Guest[Family invitation] --> API[Next.js server API]
    Host[Host management workspace] --> API
    API --> Data[PostgreSQL on Neon]
```

Set `DATABASE_URL` and `HOST_ADMIN_PASSWORD` in Vercel's server environment. Keep credentials out of `NEXT_PUBLIC_*` variables. The Neon project stays on **Free**, with automatic idle suspension and no paid services enabled. Free quotas still apply; exhaustion can suspend access rather than automatically purchasing a paid plan.

Follow the [Neon setup and migration guide](docs/NEON.md). PostgreSQL is required in both local and production environments; missing credentials or a database failure produce an error instead of falling back to JSON or empty preview data. Legacy adapters remain for migration history and isolated tests, which use synthetic families under `tests/fixtures/`. They are not a live guest store.

## Quality and interaction standards

- **Persian first:** RTL layout, Persian numerals, a dedicated poetry font and Toronto-aware dates.
- **Responsive:** One contribution card per row on phones, two on tablets and four on large screens.
- **Accessible controls:** Native form controls, keyboard navigation, visible focus, dialog focus handling and reduced-motion support.
- **Clear state:** No preselected contributions; confirmation, editing, cancellation and full-capacity states are explicit.
- **Real persistence:** A failed production save reports an error instead of pretending the response was stored.
- **Automated checks:** Strict TypeScript, ESLint, Prettier, business-rule tests and Chromium/WebKit browser journeys.

| Command                          | Purpose                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| `pnpm typecheck`                 | Check application, shared and test types                           |
| `pnpm lint`                      | Run ESLint with zero warnings                                      |
| `pnpm test`                      | Run unit and integration tests                                     |
| `pnpm --filter @yalda/web build` | Build the Vercel application                                       |
| `pnpm test:e2e`                  | Run browser journeys; legacy D1 journeys need their local fixtures |
| `pnpm format`                    | Apply the repository's Prettier formatting                         |

Install browser engines once with `pnpm exec playwright install chromium webkit`. Current roster browser tests intercept the API and run the real party-state rules against fresh in-memory data; they do not write to live guest storage. See [verification notes](docs/VERIFICATION.md) for the wider test setup.

## Find your way around

```text
apps/web/          Next.js pages, interactions and server API
packages/party/    Guest state, capacity rules and GitHub persistence
packages/shared/   Validation, Persian formatting and calendar utilities
config/            Event, roster and host configuration
apps/api/          Legacy Workers/D1 API
packages/database/ Legacy schema and migrations
tests/             Unit, integration and browser tests
docs/              Setup, architecture, assets and screenshots
```

## Contributing

For a change, open a focused pull request describing the behavior and the checks you ran. Include mobile and desktop screenshots for visual changes. Keep event content in configuration, preserve RTL and keyboard behavior, and exercise save/edit/cancel flows when changing guest interactions.

Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and the web production build before submitting. Check relevant browser journeys for interface changes.

[Architecture](docs/ARCHITECTURE.md) · [Security notes](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Asset provenance](docs/ASSETS.md)
