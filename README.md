# UBUZIMAFront

React and Vite frontend for UbuzimaCare home healthcare. Includes service browsing, visit booking and role-based dashboards for families, clinicians, coordinators and administrators.

## Local setup

Use Node.js 24. Start the [UbuzimaCare backend](https://github.com/Danny12-34/UBUZIMABackend) on port 3000, then run these commands in the frontend folder.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The development server forwards /api to http://127.0.0.1:3000. Set API_TARGET in your shell before starting Vite to use a different backend.

The frontend reads its public configuration from /api/config. Keep database credentials and privileged keys on the backend.

## Build

Run `npm run build`. The Vite configuration writes the compiled site to ../dist for the sibling backend to serve. For separate hosting, serve those files and proxy /api to the backend.
