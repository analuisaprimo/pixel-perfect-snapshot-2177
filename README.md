# FORMA

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://pixel-perfect-snapshot-2177.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4fddca2b-8bd4-45b6-8239-e232b373b3ba).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## App access and installation

- Enable **Anonymous sign-ins** in the connected Supabase/Lovable authentication settings. The app creates an anonymous, owner-scoped session after local unlock; no email is requested. That identity is tied to the browser/device and cannot be recovered on another device or after browser storage is cleared.
- The `623592` shared access code is checked by a server function and can be overridden with the server-only `FORMA_ACCESS_CODE` environment variable. It is not a personal account or a substitute for user-specific authentication. A device passkey is a local interface lock.
- Passkey/biometric unlock requires a supported platform authenticator and a secure origin (HTTPS, or localhost during development). Install the PWA from the browser's install/add-to-home-screen menu.
- Weekly meal and training plans are not yet persisted. The current schema stores logged meals, workouts, and completed sets; plan editing and automatic AI plan updates require tables added through the Lovable editor.
