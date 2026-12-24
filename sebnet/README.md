# Sebnet

The member site for the network. It's a Next.js app built with [shadcn/ui](https://ui.shadcn.com), and runs as its own service beside openfsd.

Members sign in with their openfsd CID and password. Sebnet's server talks to the openfsd web API and keeps the session in an httpOnly cookie, so browsers never contact openfsd directly.

## Run it locally

Start openfsd first, then:

```bash
npm install
OPENFSD_API_URL=http://localhost:8000 npm run dev
```

## Configuration

| Variable | Description | Default |
| --- | --- | --- |
| `OPENFSD_API_URL` | Address of the openfsd web server, as seen from Sebnet's server | `http://localhost:8000` |

The server address shown to members comes from **FSD Server Hostname** in openfsd's config editor. The setup steps on the home page cover swift and VRC, the only clients `ALLOWED_CLIENT_IDS` lets through in `docker-compose.yml`. Change both together.

## Accounts

Anyone can register. New accounts are Observers, and a supervisor can raise their rating on the Supervise page.

Members change their own password on the Account page. If someone forgets theirs, a supervisor or administrator can set a new one from the Supervise page.

Supervisors and administrators also see everyone connected there and can disconnect them. Suspending a member disconnects them too.

## Add a page

1. Create `src/app/(app)/<name>/page.tsx`. It gets the header from the shared layout, and sets its own width and padding, as `account/page.tsx` does.
2. Call `requireUser()`, or `requireSupervisor()` for staff pages, from `src/lib/session.ts`, inside a `<Suspense>` boundary, before loading any data.
3. Add calls to openfsd in `src/lib/openfsd.ts`.

Add more shadcn components with `npx shadcn@latest add <component>`.
