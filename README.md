# ShuttleCoach

ShuttleCoach is an Expo and React Native app for timed badminton shadow practice. Set up a drill, follow court and audio cues, and review the repetitions timed by the app.

## Local development

Use Node 24.15 or another Node version supported by Metro.

```sh
cd frontend
npm ci
npm run web
```

Use `npm run android` with an Android emulator or connected development device. Use `npm run ios` with a compatible iOS simulator. Match the client to Expo SDK 58.

```sh
npm test
npx tsc --noEmit
npx eslint src/app src/components/journal src/features/practice tests
npx expo-doctor
```

The current mobile flow stores preferences and timed sessions on the device. See the [design audit](docs/design/APP_AUDIT.md), [design system](docs/design/DESIGN_SYSTEM.md) and [verification report](docs/design/QA_REPORT.md) for frontend and integration scope.

To run the browser smoke test from `frontend/`, start the app or serve an Expo web export. Use Playwright and Chromium from an existing tools install or install them outside the project to keep them out of the app dependency tree.

```sh
npm install --prefix /tmp/shuttlecoach-browser-qa playwright
/tmp/shuttlecoach-browser-qa/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/shuttlecoach-browser-qa/node_modules SHUTTLE_QA_URL=http://localhost:8081 node tests/browser-smoke.cjs
```

Set `SHUTTLE_CHROME_PATH` to use an existing Chrome binary. Set `SHUTTLE_QA_CAPTURE=1` to refresh the screenshot evidence.
