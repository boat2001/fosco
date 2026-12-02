# Deploy FOSCO on cPanel Meridian

In Websites & Apps, deploy a Node.js app and upload `fosco-meridian.zip`. The ZIP contains the compiled college website, Howfar, Adboard and Lekcha frontends, plus the Express server and Prisma schema.

| Meridian setting | Value |
| --- | --- |
| Application path from root | `.` |
| Package manager | npm |
| Node.js version | `24.x` |
| Build command | `npm run build` |
| Startup command | `npm start` |
| Output directory | `client/dist` |
| Run mode | Production |

The build checks the server entry point and generates Prisma for the hosting platform. Set these variables in Meridian. Keep the production secrets in the hosting account.

- `NODE_ENV=production`
- `DATABASE_URL` for the website PostgreSQL database, plus `COLPORT_DATABASE_URL` if Colport uses a separate PostgreSQL database
- `JWT_SECRET`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` with independent production values. Preserve existing values if active sessions should continue.
- `CORS_ORIGINS=https://your-domain`
- `APP_BASE_URL`, `HOWFAR_CONTINUING_URL` and `HOWFAR_ADMISSION_BASE_URL` set to `https://your-domain/howfar`
- `PAYSTACK_SECRET_KEY` and the live SMS and email credentials described in [the Colport environment example](colport/backend/.env.example)
- `BLOB_READ_WRITE_TOKEN` if staff uploads use Vercel Blob

Meridian supplies `PORT`. This deployment needs a persistent Node process for the API, Socket.IO and scheduled jobs.

Provision or connect the production database separately. Review any pending Colport migrations before running `npm run db:migrate` with the intended database environment. For a fresh website database, `npm run seed` initializes tables and imports bundled content, and requires an `ADMIN_PASSWORD` to create the first admin. The seed replaces gallery data, so review it before using it against an existing database. Deployment does not run migrations or seeds automatically.

After the app starts, check `/api/health`, a database-backed endpoint such as `/api/today`, and the three portal routes on HTTPS. Check a Socket.IO connection and update the Paystack webhook to `/api/colport/api/payments/webhook` when switching production traffic.

## Rebuild the ZIP

From a clean checkout, run `npm ci` and `npm run build`. Choose a new local staging directory and run `node scripts/stage-meridian.mjs /path/to/stage`. In that staging directory, run `npm install --package-lock-only --ignore-scripts` to synchronize the runtime lockfile. ZIP the contents of the staging directory so `package.json` is at the archive root. Package before installing locally to keep `node_modules` out of the upload.
