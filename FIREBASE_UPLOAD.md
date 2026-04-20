# Upload Bike Masters to Firebase Hosting

This repo generates `bike_master.json` from `bike_master.xlsx`, stages it in the Firebase Hosting `public` folder, then deploys it as a static Hosting file.

After deployment, the JSON is available from your Hosting site at:

```text
/bike_master.json
```

## 1. Generate the master JSON

```bash
npm run build:masters
```

## 2. Log in to Firebase CLI

Firebase Hosting deploys use the Firebase CLI, not the Firebase Admin SDK.

```bash
firebase login
```

If you have more than one Firebase project, either set the project for this repo:

```bash
firebase use your-project-id
```

Or pass the project when uploading:

```bash
node upload_to_firebase.js --project your-project-id
```

## 3. Upload to Firebase Hosting

```bash
npm run upload:masters
```

This command copies:

```text
bike_master.json -> public/bike_master.json
```

Then it runs:

```bash
firebase deploy --only hosting --non-interactive
```

## Stage without deploying

To copy the JSON into the Hosting public folder without deploying:

```bash
npm run stage:masters
```

## Optional paths

To publish the JSON under a different Hosting URL path:

```bash
node upload_to_firebase.js --hosting-path data/bike_master.json
```

That deploys the file at:

```text
/data/bike_master.json
```
