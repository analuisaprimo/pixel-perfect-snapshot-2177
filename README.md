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

- Access is by the shared code only. The server verifies it; set the server-only `FORMA_ACCESS_CODE` environment variable to change the default.
- Profiles, meals, check-ins, workouts, exercise sets, and coach conversations are saved in this browser. They are not encrypted or synchronized to another device, and clearing this browser's site data permanently removes them.
- Records that existed only in a previous cloud setup are not automatically imported.
- Coach requests send the selected local profile and history to the Lovable AI Gateway. The app does not use a database or cloud account for user records.
- Install the PWA from the browser's install/add-to-home-screen menu.
- Weekly meal and training plans are not yet persisted. The app currently saves logged meals, workouts, and completed sets locally; plan editing and automatic AI plan updates are not implemented.
