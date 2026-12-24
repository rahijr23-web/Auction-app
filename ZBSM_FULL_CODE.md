# ZBSM Live Player Auction — Full Source Code Bundle

Total files included: 49
Updated: 2026-12-23T07:42:16.449Z
Excluded for safety/size: `data/` (live auction state & PINs), `.env*` secrets, `firebase-applet-config.json`, `bun.lock`, `node_modules/`, `dist/`, and binary image/PDF assets.

## Table of Contents
1. `package.json` (47 lines)
2. `tsconfig.json` (29 lines)
3. `vite.config.ts` (51 lines)
4. `eslint.config.mjs` (9 lines)
5. `index.html` (21 lines)
6. `.env.example` (10 lines)
7. `.gitignore` (9 lines)
8. `metadata.json` (7 lines)
9. `firebase-blueprint.json` (285 lines)
10. `firestore.rules` (363 lines)
11. `security_spec.md` (23 lines)
12. `server.ts` (2453 lines)
13. `src/App.tsx` (199 lines)
14. `src/components/Auction3DShowcase.tsx` (717 lines)
15. `src/components/AudioTranscribePanel.tsx` (386 lines)
16. `src/components/ConfettiBurst.tsx` (113 lines)
17. `src/components/ErrorBoundary.tsx` (69 lines)
18. `src/components/GoogleDriveImportPanel.tsx` (1341 lines)
19. `src/components/HostAdminView.tsx` (2877 lines)
20. `src/components/LandingGatewayScreen.tsx` (150 lines)
21. `src/components/LeagueBrandingPanel.tsx` (280 lines)
22. `src/components/OfficialSquadCardModal.tsx` (636 lines)
23. `src/components/PlayerAvatar.tsx` (50 lines)
24. `src/components/PlayerCardDownloadPanel.tsx` (522 lines)
25. `src/components/PlayerImporterPanel.tsx` (324 lines)
26. `src/components/PlayerProfileCard.tsx` (481 lines)
27. `src/components/PostAuctionExportPanel.tsx` (438 lines)
28. `src/components/PublicViewerView.tsx` (430 lines)
29. `src/components/RoleLoginScreen.tsx` (355 lines)
30. `src/components/StageDisplayView.tsx` (538 lines)
31. `src/components/StandaloneRegistrationPage.tsx` (975 lines)
32. `src/components/TeamBadge.tsx` (45 lines)
33. `src/components/TeamManagerView.tsx` (1116 lines)
34. `src/components/ThreeDotMenu.tsx` (176 lines)
35. `src/hooks/useAuctionSync.ts` (243 lines)
36. `src/index.css` (87 lines)
37. `src/main.tsx` (11 lines)
38. `src/types/auction.ts` (176 lines)
39. `src/utils/auctionExporter.ts` (724 lines)
40. `src/utils/branding.ts` (102 lines)
41. `src/utils/firebaseClient.ts` (616 lines)
42. `src/utils/googleDriveClient.ts` (200 lines)
43. `src/utils/googleWorkspaceAuth.ts` (87 lines)
44. `src/utils/googleWorkspaceServices.ts` (311 lines)
45. `src/utils/imageUpload.ts` (52 lines)
46. `src/utils/playerImporter.ts` (286 lines)
47. `src/utils/registrationPdfExporter.ts` (252 lines)
48. `src/utils/soundEffects.ts` (79 lines)
49. `src/utils/teamImporter.ts` (286 lines)

---
## FILE: `package.json` (47 lines)

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "start": "node server.ts",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@types/three": "^0.187.0",
    "@types/ws": "^8.18.2",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^13.5.1",
    "html-to-image": "^1.11.13",
    "html2canvas": "^1.4.1",
    "jspdf": "^4.2.1",
    "lucide-react": "^0.546.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "three": "^0.187.0",
    "vite": "^8.3.0",
    "ws": "^8.23.3"
  },
  "devDependencies": {
    "@firebase/eslint-plugin-security-rules": "^0.0.2",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "eslint": "^10.17.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2"
  }
}
```

## FILE: `tsconfig.json` (29 lines)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}
```

## FILE: `vite.config.ts` (51 lines)

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
```

## FILE: `eslint.config.mjs` (9 lines)

```js
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'server.ts'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
```

## FILE: `index.html` (21 lines)

```html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ZBSM Live Player Auction</title>
    <meta name="description" content="Role-authenticated live player auction platform with Host Admin, Team Manager, Stage Display, and Public Viewer consoles, real-time WebSocket sync, and JSON/CSV roster import." />
    <meta property="og:title" content="ZBSM Live Player Auction" />
    <meta property="og:description" content="Role-authenticated live player auction platform with Host Admin, Team Manager, Stage Display, and Public Viewer consoles, real-time WebSocket sync, and JSON/CSV roster import." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" crossorigin="anonymous" />
  </head>
  <body class="bg-[#090C12] text-slate-100 antialiased selection:bg-amber-500/30 selection:text-amber-200">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## FILE: `.env.example` (10 lines)

```text
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

## FILE: `.gitignore` (9 lines)

```text
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example
```

## FILE: `metadata.json` (7 lines)

```json
{
  "name": "ZBSM Live Player Auction",
  "description": "Role-authenticated live player auction platform with Host Admin, Team Manager, Stage Display, and Public Viewer consoles, real-time WebSocket sync, and JSON/CSV roster import.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
```

## FILE: `firebase-blueprint.json` (285 lines)

```json
{
  "entities": {
    "UserProfile": {
      "title": "UserProfile",
      "description": "Authenticated host operator profile synced via Google Sign-In.",
      "type": "object",
      "properties": {
        "uid": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 160
        },
        "displayName": {
          "type": "string",
          "maxLength": 100
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["uid", "email", "createdAt", "updatedAt"]
    },
    "AuctionArchive": {
      "title": "AuctionArchive",
      "description": "Cloud-saved summary record of a live auction owned by a host user.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "tournamentName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120
        },
        "currencySymbol": {
          "type": "string",
          "minLength": 1,
          "maxLength": 4
        },
        "totalTeams": {
          "type": "number"
        },
        "totalPlayers": {
          "type": "number"
        },
        "soldPlayers": {
          "type": "number"
        },
        "totalSpent": {
          "type": "number"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "tournamentName",
        "currencySymbol",
        "totalTeams",
        "totalPlayers",
        "soldPlayers",
        "totalSpent",
        "createdAt",
        "updatedAt"
      ]
    },
    "SavedTeamRecord": {
      "title": "SavedTeamRecord",
      "description": "Individual franchise team record stored under a cloud-saved auction.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "auctionId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 60
        },
        "shortCode": {
          "type": "string",
          "minLength": 1,
          "maxLength": 4
        },
        "purseTotal": {
          "type": "number"
        },
        "purseRemaining": {
          "type": "number"
        },
        "maxSquadSize": {
          "type": "number"
        },
        "color": {
          "type": "string",
          "maxLength": 16,
          "pattern": "^#[0-9a-fA-F]{3,8}$"
        },
        "logoUrl": {
          "type": "string",
          "maxLength": 500,
          "pattern": "^https?://.+"
        },
        "managerPin": {
          "type": "string",
          "maxLength": 20
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "auctionId",
        "name",
        "shortCode",
        "purseTotal",
        "purseRemaining",
        "maxSquadSize",
        "createdAt",
        "updatedAt"
      ]
    },
    "SavedPlayerRecord": {
      "title": "SavedPlayerRecord",
      "description": "Individual player auction outcome stored under a cloud-saved auction.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "auctionId": {
          "type": "string",
          "minLength": 1,
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "batch": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "category": {
          "type": "string",
          "minLength": 1,
          "maxLength": 40
        },
        "status": {
          "type": "string",
          "enum": ["pool", "available", "live", "sold", "unsold"]
        },
        "basePrice": {
          "type": "number"
        },
        "soldPrice": {
          "type": "number"
        },
        "soldToTeamShort": {
          "type": "string",
          "maxLength": 4
        },
        "photoUrl": {
          "type": "string",
          "maxLength": 500,
          "pattern": "^https?://.+"
        },
        "age": {
          "type": "number"
        },
        "jerseyName": {
          "type": "string",
          "maxLength": 40
        },
        "jerseyNumber": {
          "type": "string",
          "maxLength": 10
        },
        "jerseySize": {
          "type": "string",
          "maxLength": 10
        },
        "playingStyle": {
          "type": "string",
          "maxLength": 60
        },
        "mobileNumber": {
          "type": "string",
          "maxLength": 24
        },
        "registrationCode": {
          "type": "string",
          "maxLength": 24
        },
        "registeredAt": {
          "type": "number"
        },
        "notes": {
          "type": "string",
          "maxLength": 180
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": [
        "ownerId",
        "auctionId",
        "name",
        "batch",
        "category",
        "status",
        "basePrice",
        "createdAt",
        "updatedAt"
      ]
    }
  },
  "firestore": {
    "/users/{userId}": {
      "schema": { "$ref": "#/entities/UserProfile" },
      "description": "Private authenticated operator profile gated strictly to owner."
    },
    "/users/{userId}/auctions/{auctionId}": {
      "schema": { "$ref": "#/entities/AuctionArchive" },
      "description": "Cloud-saved auction snapshots owned by the signed-in host."
    },
    "/users/{userId}/auctions/{auctionId}/teams/{teamId}": {
      "schema": { "$ref": "#/entities/SavedTeamRecord" },
      "description": "Saved franchise team records belonging to a host auction snapshot."
    },
    "/users/{userId}/auctions/{auctionId}/players/{playerId}": {
      "schema": { "$ref": "#/entities/SavedPlayerRecord" },
      "description": "Saved player pool and sale records belonging to a host auction snapshot."
    }
  }
}
```

## FILE: `firestore.rules` (363 lines)

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Pillar 1 / Global Safety Net: Default-deny all unmatched paths
    match /{document=**} {
      allow read, write: if false;
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isVerifiedUser() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function isOwner(userId) {
      return isVerifiedUser() && request.auth.uid == userId;
    }

    function isAdmin() {
      return isVerifiedUser() && (
        request.auth.token.email == 'rahiislam258080@gmail.com' ||
        exists(/databases/$(database)/documents/admins/$(request.auth.uid))
      );
    }

    function isValidUserProfile(data, userId) {
      return data.keys().hasAll(['uid', 'email', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'email', 'displayName', 'createdAt', 'updatedAt'])
        && isValidId(data.uid)
        && data.uid == userId
        && data.email is string
        && data.email.size() >= 3
        && data.email.size() <= 160
        && (!('displayName' in data) || (data.displayName is string && data.displayName.size() <= 100))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidAuctionArchive(data, userId) {
      return data.keys().hasAll([
          'ownerId',
          'tournamentName',
          'currencySymbol',
          'totalTeams',
          'totalPlayers',
          'soldPlayers',
          'totalSpent',
          'createdAt',
          'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId',
          'tournamentName',
          'currencySymbol',
          'totalTeams',
          'totalPlayers',
          'soldPlayers',
          'totalSpent',
          'createdAt',
          'updatedAt'
        ])
        && isValidId(data.ownerId)
        && data.ownerId == userId
        && data.tournamentName is string
        && data.tournamentName.size() >= 1
        && data.tournamentName.size() <= 120
        && data.currencySymbol is string
        && data.currencySymbol.size() >= 1
        && data.currencySymbol.size() <= 4
        && data.totalTeams is number && data.totalTeams >= 0 && data.totalTeams <= 100
        && data.totalPlayers is number && data.totalPlayers >= 0 && data.totalPlayers <= 2000
        && data.soldPlayers is number && data.soldPlayers >= 0 && data.soldPlayers <= 2000
        && data.totalSpent is number && data.totalSpent >= 0
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidSavedTeamRecord(data, userId, auctionId) {
      return data.keys().hasAll([
          'ownerId',
          'auctionId',
          'name',
          'shortCode',
          'purseTotal',
          'purseRemaining',
          'maxSquadSize',
          'createdAt',
          'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId',
          'auctionId',
          'name',
          'shortCode',
          'purseTotal',
          'purseRemaining',
          'maxSquadSize',
          'color',
          'logoUrl',
          'managerPin',
          'createdAt',
          'updatedAt'
        ])
        && isValidId(data.ownerId)
        && data.ownerId == userId
        && isValidId(data.auctionId)
        && data.auctionId == auctionId
        && data.name is string
        && data.name.size() >= 1
        && data.name.size() <= 60
        && data.shortCode is string
        && data.shortCode.size() >= 1
        && data.shortCode.size() <= 4
        && data.purseTotal is number && data.purseTotal >= 0
        && data.purseRemaining is number && data.purseRemaining >= 0
        && data.maxSquadSize is number && data.maxSquadSize >= 1 && data.maxSquadSize <= 30
        && (!('color' in data) || (data.color is string && data.color.size() <= 16 && data.color.matches('^#[0-9a-fA-F]{3,8}$')))
        && (!('logoUrl' in data) || (data.logoUrl is string && data.logoUrl.size() <= 500 && data.logoUrl.matches('^https?://.+')))
        && (!('managerPin' in data) || (data.managerPin is string && data.managerPin.size() <= 20))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidSavedPlayerRecord(data, userId, auctionId) {
      return data.keys().hasAll([
          'ownerId',
          'auctionId',
          'name',
          'batch',
          'category',
          'status',
          'basePrice',
          'createdAt',
          'updatedAt'
        ])
        && data.keys().hasOnly([
          'ownerId',
          'auctionId',
          'name',
          'batch',
          'category',
          'status',
          'basePrice',
          'soldPrice',
          'soldToTeamShort',
          'photoUrl',
          'age',
          'jerseyName',
          'jerseyNumber',
          'jerseySize',
          'playingStyle',
          'mobileNumber',
          'registrationCode',
          'registeredAt',
          'notes',
          'createdAt',
          'updatedAt'
        ])
        && isValidId(data.ownerId)
        && data.ownerId == userId
        && isValidId(data.auctionId)
        && data.auctionId == auctionId
        && data.name is string
        && data.name.size() >= 1
        && data.name.size() <= 80
        && data.batch is string
        && data.batch.size() >= 1
        && data.batch.size() <= 40
        && data.category is string
        && data.category.size() >= 1
        && data.category.size() <= 40
        && data.status in ['pool', 'available', 'live', 'sold', 'unsold']
        && data.basePrice is number && data.basePrice >= 0
        && (!('soldPrice' in data) || (data.soldPrice is number && data.soldPrice >= 0))
        && (!('soldToTeamShort' in data) || (data.soldToTeamShort is string && data.soldToTeamShort.size() <= 4))
        && (!('photoUrl' in data) || (data.photoUrl is string && data.photoUrl.size() <= 500 && data.photoUrl.matches('^https?://.+')))
        && (!('age' in data) || (data.age is number && data.age >= 8 && data.age <= 99))
        && (!('jerseyName' in data) || (data.jerseyName is string && data.jerseyName.size() <= 40))
        && (!('jerseyNumber' in data) || (data.jerseyNumber is string && data.jerseyNumber.size() <= 10))
        && (!('jerseySize' in data) || (data.jerseySize is string && data.jerseySize.size() <= 10))
        && (!('playingStyle' in data) || (data.playingStyle is string && data.playingStyle.size() <= 60))
        && (!('mobileNumber' in data) || (data.mobileNumber is string && data.mobileNumber.size() <= 24))
        && (!('registrationCode' in data) || (data.registrationCode is string && data.registrationCode.size() <= 24))
        && (!('registeredAt' in data) || (data.registeredAt is number && data.registeredAt >= 0))
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 180))
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    match /users/{userId} {
      allow get: if isValidId(userId) && (isOwner(userId) || isAdmin());
      allow list: if isVerifiedUser() && (resource.data.uid == request.auth.uid || isAdmin());
      allow create: if isValidId(userId)
        && isOwner(userId)
        && isValidUserProfile(incoming(), userId)
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isValidId(userId)
        && isValidUserProfile(incoming(), userId)
        && (isOwner(userId) || isAdmin())
        && incoming().uid == existing().uid
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          isAdmin() ||
          incoming().diff(existing()).affectedKeys().hasOnly(['email', 'displayName', 'updatedAt'])
        );
      allow delete: if isValidId(userId) && isAdmin();

      match /auctions/{auctionId} {
        allow get: if isValidId(userId) && isValidId(auctionId) && (isOwner(userId) || isAdmin());
        allow list: if isVerifiedUser() && (resource.data.ownerId == request.auth.uid || isAdmin());
        allow create: if isValidId(userId)
          && isValidId(auctionId)
          && isOwner(userId)
          && isValidAuctionArchive(incoming(), userId)
          && incoming().createdAt == request.time
          && incoming().updatedAt == request.time
          && existsAfter(/databases/$(database)/documents/users/$(userId));
        allow update: if isValidId(userId)
          && isValidId(auctionId)
          && isValidAuctionArchive(incoming(), userId)
          && (isOwner(userId) || isAdmin())
          && incoming().ownerId == existing().ownerId
          && incoming().createdAt == existing().createdAt
          && incoming().updatedAt == request.time
          && (
            isAdmin() ||
            incoming().diff(existing()).affectedKeys().hasOnly([
              'tournamentName',
              'currencySymbol',
              'totalTeams',
              'totalPlayers',
              'soldPlayers',
              'totalSpent',
              'updatedAt'
            ])
          );
        allow delete: if isValidId(userId) && isValidId(auctionId) && (isOwner(userId) || isAdmin());

        match /teams/{teamId} {
          allow get: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(teamId)
            && (isOwner(userId) || isAdmin());
          allow list: if isVerifiedUser() && (resource.data.ownerId == request.auth.uid || isAdmin());
          allow create: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(teamId)
            && isOwner(userId)
            && isValidSavedTeamRecord(incoming(), userId, auctionId)
            && incoming().createdAt == request.time
            && incoming().updatedAt == request.time
            && (
              exists(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)) ||
              existsAfter(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId))
            )
            && getAfter(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)).data.ownerId == userId;
          allow update: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(teamId)
            && isValidSavedTeamRecord(incoming(), userId, auctionId)
            && (isOwner(userId) || isAdmin())
            && incoming().ownerId == existing().ownerId
            && incoming().auctionId == existing().auctionId
            && incoming().createdAt == existing().createdAt
            && incoming().updatedAt == request.time
            && get(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)).data.ownerId == existing().ownerId
            && (
              isAdmin() ||
              incoming().diff(existing()).affectedKeys().hasOnly([
                'name',
                'shortCode',
                'purseTotal',
                'purseRemaining',
                'maxSquadSize',
                'color',
                'logoUrl',
                'managerPin',
                'updatedAt'
              ])
            );
          allow delete: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(teamId)
            && (isOwner(userId) || isAdmin());
        }

        match /players/{playerId} {
          allow get: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(playerId)
            && (isOwner(userId) || isAdmin());
          allow list: if isVerifiedUser() && (resource.data.ownerId == request.auth.uid || isAdmin());
          allow create: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(playerId)
            && isOwner(userId)
            && isValidSavedPlayerRecord(incoming(), userId, auctionId)
            && incoming().createdAt == request.time
            && incoming().updatedAt == request.time
            && (
              exists(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)) ||
              existsAfter(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId))
            )
            && getAfter(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)).data.ownerId == userId;
          allow update: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(playerId)
            && isValidSavedPlayerRecord(incoming(), userId, auctionId)
            && (isOwner(userId) || isAdmin())
            && incoming().ownerId == existing().ownerId
            && incoming().auctionId == existing().auctionId
            && incoming().createdAt == existing().createdAt
            && incoming().updatedAt == request.time
            && get(/databases/$(database)/documents/users/$(userId)/auctions/$(auctionId)).data.ownerId == existing().ownerId
            && (
              isAdmin() ||
              incoming().diff(existing()).affectedKeys().hasOnly([
                'name',
                'batch',
                'category',
                'status',
                'basePrice',
                'soldPrice',
                'soldToTeamShort',
                'photoUrl',
                'age',
                'jerseyName',
                'jerseyNumber',
                'jerseySize',
                'playingStyle',
                'mobileNumber',
                'registrationCode',
                'registeredAt',
                'notes',
                'updatedAt'
              ])
            );
          allow delete: if isValidId(userId)
            && isValidId(auctionId)
            && isValidId(playerId)
            && (isOwner(userId) || isAdmin());
        }
      }
    }
  }
}
```

## FILE: `security_spec.md` (23 lines)

```md
# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Owner-Only PII & Archives**: A user document (`/users/{userId}`) and all nested auction archives (`/users/{userId}/auctions/{auctionId}` and its `/teams/{teamId}` and `/players/{playerId}` subcollections) may only be read or written by the verified Google user whose `request.auth.uid == userId` (`request.auth.token.email_verified == true`), or a verified bootstrapped admin.
3. **Master Gate Enforcement**: Child writes under `/teams/{teamId}` and `/players/{playerId}` verify the parent `/users/{userId}/auctions/{auctionId}` document exists and belongs to `userId` (`get(...)` / `exists(...)` or `existsAfter(...)` for atomic batches).
4. **Immutable Ownership & Timestamps**: `ownerId` / `uid`, `auctionId`, and `createdAt` cannot be modified after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Strict Key & Length Bounds**: Every document enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, numeric non-negativity, and `.size()` caps on every string and document ID (`^[a-zA-Z0-9_-]+$`, `<= 128`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Cross-user read of `/users/u2/auctions/a1` while signed in as `u1`
3. Unverified email write (`email_verified == false`) to `/users/u1`
4. Shadow field injection (`isAdmin: true`) on `/users/u1`
5. ID poisoning with oversized or invalid characters (`/users/u1/auctions/a..$bad`)
6. Forged `ownerId` (`ownerId: 'victim'`) inside `/users/u1/auctions/a1`
7. Client-forged past `createdAt` timestamp instead of `request.time`
8. Mutating immutable `createdAt` or `ownerId` on update of `/users/u1/auctions/a1`
9. Oversized `tournamentName` (> 120 chars) on `/users/u1/auctions/a1`
10. Negative `purseTotal` or `basePrice` on `/teams/{teamId}` or `/players/{playerId}`
11. Orphaned `/teams/t1` write referencing non-existent parent `auctionId`
12. Invalid player `status` (`"hacked"`) on `/players/p1`
```

## FILE: `server.ts` (2453 lines)

```ts
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  ActivityLogEntry,
  AuctionBlockState,
  AuctionSettings,
  AuctionSnapshot,
  BidEntry,
  ConnectedPresence,
  PlayerProfile,
  RolePinsConfig,
  RoleType,
  Team,
} from './src/types/auction.ts';
import { computeMaxBidForTeam, getTeamSquadCount } from './src/types/auction.ts';

interface StoredAuctionState {
  authSecret: string;
  usingDefaultPins: boolean;
  pins: RolePinsConfig;
  settings: AuctionSettings;
  teams: Team[];
  players: PlayerProfile[];
  auction: AuctionBlockState;
  activityLog: ActivityLogEntry[];
}

interface AuthenticatedSocket extends WebSocket {
  clientId: string;
  role: RoleType;
  teamId?: string;
  isAlive: boolean;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'auction-state.json');

// Audio transcription requires v1beta with aistudio-build User-Agent header
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function createInitialState(): StoredAuctionState {
  return {
    authSecret: crypto.randomBytes(32).toString('hex'),
    usingDefaultPins: true,
    pins: {
      hostPin: '2026',
      stagePin: '8888',
      viewerPin: '1111',
    },
    settings: {
      tournamentName: 'ZBSM Premier League Auction',
      currencySymbol: '৳',
      defaultTimerSeconds: 15,
      bidResetSeconds: 5,
      bidIncrements: [500, 1000, 2000, 5000],
      allowManagerSelfBid: true,
      reserveMinBasePerSlot: true,
      autoHammerOnExpiry: true,
      registrationOpen: true,
      maxRegistrations: 100,
      leagueLogo: '',
      cardHeaderTitle: 'PLAYER PROFILE',
      cardStampText: 'PLAYER CONFIRMED',
    },
    teams: [
      {
        id: 'team_strikers',
        name: "Batch '18 Strikers",
        shortCode: 'STR',
        color: '#EAB308',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1001',
      },
      {
        id: 'team_royals',
        name: 'Zonal Royals',
        shortCode: 'ROY',
        color: '#3B82F6',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1002',
      },
      {
        id: 'team_tigers',
        name: "Batch '20 Tigers",
        shortCode: 'TGR',
        color: '#10B981',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1003',
      },
      {
        id: 'team_knights',
        name: 'Alumni Knights',
        shortCode: 'KNT',
        color: '#F43F5E',
        purseTotal: 50000,
        purseRemaining: 50000,
        maxSquadSize: 10,
        managerPin: '1004',
      },
    ],
    players: [
      {
        id: 'plr_1',
        name: 'Tanvir Rahman',
        photo: '/src/assets/images/player_portrait_opener_1797490277067.jpg',
        batch: "Batch '18",
        category: 'Opening Batsman',
        basePrice: 3000,
        status: 'available',
        jerseyNumber: '45',
        notes: 'Right-hand aggressive opener, 2025 Best Batter',
        lotOrder: 1,
      },
      {
        id: 'plr_2',
        name: 'Mehedi Hasan Rafi',
        photo: '/src/assets/images/player_portrait_bowler_1797490277593.jpg',
        batch: "Batch '19",
        category: 'Fast Bowler',
        basePrice: 2500,
        status: 'available',
        jerseyNumber: '19',
        notes: 'Death-over specialist, 132 km/h pace',
        lotOrder: 2,
      },
      {
        id: 'plr_3',
        name: 'Hamza Chowdhury',
        photo: '/src/assets/images/player_portrait_allrounder_1797490278099.jpg',
        batch: "Batch '20",
        category: 'All-Rounder',
        basePrice: 3500,
        status: 'available',
        jerseyNumber: '27',
        notes: 'Left-arm orthodox & middle-order finisher',
        lotOrder: 3,
      },
      {
        id: 'plr_4',
        name: 'Nabil Ahmed',
        photo: '/src/assets/images/player_portrait_keeper_1797490278243.jpg',
        batch: "Batch '17",
        category: 'Wicketkeeper',
        basePrice: 2000,
        status: 'available',
        jerseyNumber: '24',
        notes: 'Safe gloves and anchor batsman',
        lotOrder: 4,
      },
      {
        id: 'plr_5',
        name: 'Farhan Sadik',
        photo: '',
        batch: "Batch '21",
        category: 'Spin Bowler',
        basePrice: 1500,
        status: 'available',
        jerseyNumber: '08',
        notes: 'Leg-break googly bowler',
        lotOrder: 5,
      },
      {
        id: 'plr_6',
        name: 'Sajid Islam',
        photo: '',
        batch: "Batch '22",
        category: 'All-Rounder',
        basePrice: 1500,
        status: 'available',
        jerseyNumber: '11',
        notes: 'Emerging batch captain',
        lotOrder: 6,
      },
    ],
    auction: {
      status: 'idle',
      currentPlayerId: null,
      currentBid: 0,
      highestBidderTeamId: null,
      timerSeconds: 15,
      timerDuration: 15,
      lastStampTeamId: null,
      lastStampAmount: 0,
      bids: [],
    },
    activityLog: [
      {
        id: 'log_init',
        timestamp: Date.now(),
        type: 'system',
        message: 'Auction room initialized with 4 starter teams and 6 registered players.',
      },
    ],
  };
}

function loadState(): StoredAuctionState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoredAuctionState;
      if (parsed && parsed.pins && parsed.settings && Array.isArray(parsed.teams)) {
        if (parsed.settings.autoHammerOnExpiry === undefined) {
          parsed.settings.autoHammerOnExpiry = true;
        }
        if (parsed.settings.bidResetSeconds === undefined) {
          parsed.settings.bidResetSeconds = 12;
        }
        if (parsed.settings.registrationOpen === undefined) {
          parsed.settings.registrationOpen = true;
        }
        if (parsed.settings.maxRegistrations === undefined) {
          parsed.settings.maxRegistrations = 100;
        }
        if (parsed.settings.leagueLogo === undefined) {
          parsed.settings.leagueLogo = '';
        }
        if (!parsed.settings.cardHeaderTitle) {
          parsed.settings.cardHeaderTitle = 'PLAYER PROFILE';
        }
        if (!parsed.settings.cardStampText) {
          parsed.settings.cardStampText = 'PLAYER CONFIRMED';
        }
        parsed.usingDefaultPins =
          parsed.pins.hostPin === '2026' &&
          parsed.pins.stagePin === '8888' &&
          parsed.pins.viewerPin === '1111';
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load auction state, initializing defaults:', err);
  }
  const initial = createInitialState();
  saveStateImmediate(initial);
  return initial;
}

function saveStateImmediate(target: StoredAuctionState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    const serialized =
      target.players.length > 20 ? JSON.stringify(target) : JSON.stringify(target, null, 2);
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to persist auction state:', err);
  }
}

let state: StoredAuctionState = loadState();
let persistTimer: NodeJS.Timeout | null = null;

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    saveStateImmediate(state);
  }, 150);
}

function pushLog(type: ActivityLogEntry['type'], message: string): void {
  state.activityLog.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    type,
    message,
  });
  if (state.activityLog.length > 80) {
    state.activityLog = state.activityLog.slice(0, 80);
  }
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  role: RoleType;
  teamId?: string;
  iat: number;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', state.authSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined | null): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', state.authSecret).update(encoded).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!['host', 'manager', 'stage', 'viewer'].includes(decoded.role)) return null;
    if (decoded.role === 'manager') {
      const teamExists = state.teams.some((t) => t.id === decoded.teamId);
      if (!teamExists) return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

const clients = new Set<AuthenticatedSocket>();

function computePresence(): ConnectedPresence {
  const presence: ConnectedPresence = {
    host: 0,
    manager: 0,
    stage: 0,
    viewer: 0,
    teamManagersOnline: [],
  };
  const managerTeams = new Set<string>();
  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    presence[client.role] += 1;
    if (client.role === 'manager' && client.teamId) {
      managerTeams.add(client.teamId);
    }
  }
  presence.teamManagersOnline = Array.from(managerTeams);
  return presence;
}

const PRIVATE_PLAYER_FIELDS: ReadonlyArray<keyof PlayerProfile> = [
  'mobileNumber',
  'jerseySize',
  'jerseyName',
  'jerseyNumber',
  'age',
  'registrationCode',
  'notes',
];

function shortPhotoHash(dataUrl: string): string {
  return crypto.createHash('sha1').update(dataUrl).digest('hex').slice(0, 10);
}

function toWirePhotoUrl(player: PlayerProfile): string {
  const raw = (player.photo || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) {
    return `/api/photos/${encodeURIComponent(player.id)}?v=${shortPhotoHash(raw)}`;
  }
  return raw;
}

const photoBufferCache = new Map<string, { mime: string; buffer: Buffer }>();
const MAX_PHOTO_CACHE = 500;

function sanitizePlayerForRole(
  player: PlayerProfile,
  role: RoleType,
  teamId?: string,
): PlayerProfile {
  const wirePhoto = toWirePhotoUrl(player);
  if (role === 'host') {
    return { ...player, photo: wirePhoto };
  }
  const ownsPlayer =
    role === 'manager' &&
    player.status === 'sold' &&
    Boolean(teamId) &&
    String(player.soldToTeamId) === String(teamId);
  if (ownsPlayer) {
    return { ...player, photo: wirePhoto };
  }
  const clean: PlayerProfile = { ...player, photo: wirePhoto };
  for (const field of PRIVATE_PLAYER_FIELDS) {
    delete clean[field];
  }
  return clean;
}

function sanitizeActivityLogForRole(
  entries: ActivityLogEntry[],
  role: RoleType,
): ActivityLogEntry[] {
  if (role === 'host') {
    return [...entries];
  }
  return entries.map((entry) => {
    let message = entry.message;
    // Strip any historical registration codes, jersey tags, or phone numbers
    if (/^New registration/i.test(message)) {
      message = message
        .replace(/\s*\[[^\]]+\]/g, '')
        .replace(/,\s*#[^\s)]+(?:\s+[A-Z0-9]+)?/gi, '');
    }
    message = message.replace(/(\+?88)?01[3-9]\d{8}/g, '[hidden]');
    return { ...entry, message };
  });
}

function buildSnapshotForRole(role: RoleType, teamId?: string): AuctionSnapshot {
  const sanitizedTeams: Team[] = state.teams.map((t) => {
    const acquiredIds = state.players
      .filter((p) => p.status === 'sold' && p.soldToTeamId === t.id)
      .map((p) => p.id);
    if (role === 'host') {
      return { ...t, players: acquiredIds };
    }
    const { managerPin: _pin, ...rest } = t;
    return { ...rest, players: acquiredIds };
  });

  const sanitizedPlayers: PlayerProfile[] = state.players.map((p) =>
    sanitizePlayerForRole(p, role, teamId),
  );

  const snapshot: AuctionSnapshot = {
    settings: { ...state.settings },
    teams: sanitizedTeams,
    players: sanitizedPlayers,
    auction: {
      ...state.auction,
      bids: [...state.auction.bids],
    },
    presence: computePresence(),
    activityLog: sanitizeActivityLogForRole(state.activityLog, role),
  };

  if (role === 'host') {
    snapshot.pins = { ...state.pins };
  }
  return snapshot;
}

function broadcastState(): void {
  const payloadCache = new Map<string, string>();
  for (const client of clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    const cacheKey = `${client.role}:${client.role === 'manager' ? client.teamId || '' : ''}`;
    let serialized = payloadCache.get(cacheKey);
    if (!serialized) {
      serialized = JSON.stringify({
        type: 'state:sync',
        payload: buildSnapshotForRole(client.role, client.teamId),
      });
      payloadCache.set(cacheKey, serialized);
    }
    client.send(serialized);
  }
}

function sendError(ws: WebSocket, message: string): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'action:error', message }));
  }
}

function recalculateTeamPurses(): void {
  for (const team of state.teams) {
    const spent = state.players
      .filter((p) => p.status === 'sold' && p.soldToTeamId === team.id)
      .reduce((sum, p) => sum + (p.soldPrice || 0), 0);
    team.purseRemaining = Math.max(0, team.purseTotal - spent);
  }
}

function handleAction(
  actor: { role: RoleType; teamId?: string },
  type: string,
  payload: Record<string, unknown>,
): { ok: true } | { ok: false; error: string } {
  if (actor.role === 'stage' || actor.role === 'viewer') {
    return { ok: false, error: 'Read-only role cannot perform auction mutations.' };
  }

  // Bidding action (Host or authorized Team Manager)
  if (type === 'bid:place') {
    if (actor.role === 'manager' && !state.settings.allowManagerSelfBid) {
      return { ok: false, error: 'Manager self-bidding is currently disabled by Host.' };
    }
    const requestedTeamId =
      actor.role === 'manager' ? actor.teamId : String(payload.teamId || '');
    if (!requestedTeamId) {
      return { ok: false, error: 'Target team is required for a bid.' };
    }
    if (actor.role === 'manager' && payload.teamId && payload.teamId !== actor.teamId) {
      return { ok: false, error: 'Managers can only bid for their assigned team.' };
    }
    const team = state.teams.find((t) => t.id === requestedTeamId);
    if (!team) {
      return { ok: false, error: 'Team not found.' };
    }
    if (state.auction.status !== 'bidding' && !(actor.role === 'host' && state.auction.status === 'paused')) {
      return { ok: false, error: 'Bidding is not currently active on the stage.' };
    }
    const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
    if (!player) {
      return { ok: false, error: 'No player is currently on the block.' };
    }
    if (state.auction.highestBidderTeamId === team.id) {
      return { ok: false, error: `${team.name} already holds the highest bid.` };
    }
    const currentSquadCount = getTeamSquadCount(team.id, state.players);
    if (currentSquadCount >= team.maxSquadSize) {
      return { ok: false, error: `${team.name} squad is already full (${team.maxSquadSize}).` };
    }

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Invalid bid amount.' };
    }

    const isOpeningBid = state.auction.highestBidderTeamId === null;
    const minRequired = isOpeningBid ? player.basePrice : state.auction.currentBid + 1;
    if (amount < minRequired) {
      return {
        ok: false,
        error: isOpeningBid
          ? `Opening bid must be at least ${state.settings.currencySymbol}${player.basePrice.toLocaleString()}.`
          : `Bid must exceed current bid of ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
      };
    }

    const maxAllowed = computeMaxBidForTeam(
      team,
      state.players,
      state.settings.reserveMinBasePerSlot,
    );
    if (amount > maxAllowed) {
      return {
        ok: false,
        error: `${team.name} max allowed bid is ${state.settings.currencySymbol}${maxAllowed.toLocaleString()} (preserving purse for remaining squad slots).`,
      };
    }

    const entry: BidEntry = {
      id: `bid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.id,
      teamId: team.id,
      teamName: team.name,
      teamColor: team.color,
      amount: Math.round(amount),
      placedByRole: actor.role === 'host' ? 'host' : 'manager',
      timestamp: Date.now(),
    };

    state.auction.currentBid = entry.amount;
    state.auction.highestBidderTeamId = team.id;
    state.auction.bids.unshift(entry);
    if (state.auction.bids.length > 30) {
      state.auction.bids = state.auction.bids.slice(0, 30);
    }
    if (state.auction.status === 'bidding') {
      const nextTimer =
        state.auction.timerSeconds < 60
          ? Math.min(60, state.auction.timerSeconds + 5)
          : state.auction.timerSeconds;
      state.auction.timerSeconds = nextTimer;
      if (state.auction.timerSeconds > state.auction.timerDuration) {
        state.auction.timerDuration = state.auction.timerSeconds;
      }
    }
    pushLog(
      'bid',
      `${team.shortCode} bid ${state.settings.currencySymbol}${entry.amount.toLocaleString()} for ${player.name}`,
    );
    schedulePersist();
    broadcastState();
    return { ok: true };
  }

  // All remaining commands require Host Admin role
  if (actor.role !== 'host') {
    return { ok: false, error: 'Host Admin authorization is required for this control.' };
  }

  switch (type) {
    case 'auction:select_player': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (target.status === 'pool') {
        return {
          ok: false,
          error: 'Player is pending registration approval. Approve them into the live pool first.',
        };
      }
      if (target.status === 'sold') {
        return { ok: false, error: 'Player is already sold. Reset status first to re-auction.' };
      }
      // Return previous live player if not sold/unsold
      if (state.auction.currentPlayerId && state.auction.currentPlayerId !== target.id) {
        const prev = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (prev && prev.status === 'live') {
          prev.status = 'available';
        }
      }
      target.status = 'live';
      state.auction = {
        status: 'bidding',
        currentPlayerId: target.id,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog('system', `${target.name} (${target.category}) placed on the auction block.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:spin_random': {
      const batchFilter = String(payload.batch || '').trim();
      const categoryFilter = String(payload.category || '').trim();
      const candidates = state.players.filter((p) => {
        if (p.status !== 'available') return false;
        if (batchFilter && batchFilter !== 'all' && p.batch !== batchFilter) return false;
        if (categoryFilter && categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        return true;
      });
      if (candidates.length === 0) {
        return { ok: false, error: 'No available players match the selected batch/category filter.' };
      }
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      if (state.auction.currentPlayerId && state.auction.currentPlayerId !== chosen.id) {
        const prev = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (prev && prev.status === 'live') {
          prev.status = 'available';
        }
      }
      chosen.status = 'live';
      state.auction = {
        status: 'bidding',
        currentPlayerId: chosen.id,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog(
        'system',
        `Random Spin selected ${chosen.name} (${chosen.batch} · ${chosen.category}).`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:toggle_pause': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      if (state.auction.status === 'bidding') {
        state.auction.status = 'paused';
      } else if (state.auction.status === 'paused') {
        state.auction.status = 'bidding';
      }
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:reset_timer': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      state.auction.timerSeconds = state.settings.defaultTimerSeconds;
      state.auction.timerDuration = state.settings.defaultTimerSeconds;
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:extend_timer': {
      if (!state.auction.currentPlayerId) {
        return { ok: false, error: 'No active player on stage.' };
      }
      const addRaw = Number(payload.seconds ?? 10);
      const addSeconds = Number.isFinite(addRaw) ? Math.max(1, Math.min(60, Math.round(addRaw))) : 10;
      const nextSeconds = Math.min(120, state.auction.timerSeconds + addSeconds);
      state.auction.timerSeconds = nextSeconds;
      if (nextSeconds > state.auction.timerDuration) {
        state.auction.timerDuration = nextSeconds;
      }
      pushLog('system', `Host extended lot timer by +${addSeconds}s (${nextSeconds}s remaining).`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:undo_bid': {
      if (state.auction.bids.length === 0) {
        return { ok: false, error: 'No bids to undo for current player.' };
      }
      const removed = state.auction.bids.shift()!;
      const nextTop = state.auction.bids[0];
      if (nextTop) {
        state.auction.currentBid = nextTop.amount;
        state.auction.highestBidderTeamId = nextTop.teamId;
      } else {
        state.auction.currentBid = 0;
        state.auction.highestBidderTeamId = null;
      }
      pushLog(
        'system',
        `Host reverted bid of ${state.settings.currencySymbol}${removed.amount.toLocaleString()} by ${removed.teamName}.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:mark_sold': {
      const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
      if (!player) return { ok: false, error: 'No player on stage.' };
      const team = state.teams.find((t) => t.id === state.auction.highestBidderTeamId);
      if (!team || state.auction.currentBid <= 0) {
        return { ok: false, error: 'Cannot mark SOLD without an active highest bidder.' };
      }
      if (getTeamSquadCount(team.id, state.players) >= team.maxSquadSize) {
        return { ok: false, error: `${team.name} squad is already full (${team.maxSquadSize}).` };
      }
      player.status = 'sold';
      player.soldPrice = state.auction.currentBid;
      player.soldToTeamId = team.id;
      recalculateTeamPurses();
      state.auction.status = 'sold_stamp';
      state.auction.lastStampTeamId = team.id;
      state.auction.lastStampAmount = state.auction.currentBid;
      pushLog(
        'sold',
        `SOLD: ${player.name} to ${team.name} for ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:mark_unsold': {
      const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
      if (!player) return { ok: false, error: 'No player on stage.' };
      player.status = 'unsold';
      player.soldPrice = undefined;
      player.soldToTeamId = undefined;
      recalculateTeamPurses();
      state.auction.status = 'unsold_stamp';
      state.auction.lastStampTeamId = null;
      state.auction.lastStampAmount = 0;
      pushLog('unsold', `UNSOLD: ${player.name} passed to unsold pool.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:clear_stage': {
      if (state.auction.currentPlayerId) {
        const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
        if (player && player.status === 'live') {
          player.status = 'available';
        }
      }
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:requeue_unsold': {
      let count = 0;
      for (const p of state.players) {
        if (p.status === 'unsold') {
          p.status = 'available';
          count += 1;
        }
      }
      if (count > 0) {
        pushLog('system', `Re-opened ${count} unsold player(s) to available pool.`);
        schedulePersist();
        broadcastState();
      }
      return { ok: true };
    }

    case 'players:import': {
      const incoming = Array.isArray(payload.players) ? payload.players : [];
      const mode = payload.mode === 'replace' ? 'replace' : 'merge';
      if (incoming.length === 0) {
        return { ok: false, error: 'No valid player records provided.' };
      }

      const teamIdByShort = new Map(
        state.teams.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
      );
      const validTeamIds = new Set(state.teams.map((t) => t.id));
      const existingById = new Map(state.players.map((p) => [p.id, p]));
      const existingByRegCode = new Map(
        state.players
          .filter((p) => p.registrationCode)
          .map((p) => [p.registrationCode!.trim().toUpperCase(), p]),
      );
      const existingByName = new Map(
        state.players.map((p) => [p.name.trim().toLowerCase(), p]),
      );
      const normalized: PlayerProfile[] = incoming
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 80);
          if (!name) return null;
          const incomingId = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 128) : '';
          const incomingRegCode = item.registrationCode ? String(item.registrationCode).trim().slice(0, 24) : '';
          const existingMatch =
            (incomingId && existingById.get(incomingId)) ||
            (incomingRegCode && existingByRegCode.get(incomingRegCode.toUpperCase())) ||
            existingByName.get(name.toLowerCase());
          const basePriceRaw = Number(item.basePrice);
          const basePrice =
            Number.isFinite(basePriceRaw) && basePriceRaw >= 0 ? Math.round(basePriceRaw) : 1000;
          const rawStatus = String(item.status || 'available');
          let status: PlayerProfile['status'] = [
            'pool',
            'available',
            'live',
            'sold',
            'unsold',
          ].includes(rawStatus)
            ? (rawStatus as PlayerProfile['status'])
            : 'available';
          const rawTeamId = item.soldToTeamId ? String(item.soldToTeamId).trim() : '';
          const rawTeamShort = item.soldToTeamShort
            ? String(item.soldToTeamShort).trim().toUpperCase()
            : '';
          const resolvedTeamId =
            rawTeamId && validTeamIds.has(rawTeamId)
              ? rawTeamId
              : rawTeamShort && teamIdByShort.has(rawTeamShort)
                ? teamIdByShort.get(rawTeamShort)
                : undefined;
          const soldPriceRaw = Number(item.soldPrice);
          const soldPrice =
            status === 'sold' && resolvedTeamId && Number.isFinite(soldPriceRaw) && soldPriceRaw >= 0
              ? Math.round(soldPriceRaw)
              : undefined;
          if (status === 'sold' && !resolvedTeamId) {
            status = 'available';
          }
          const incomingPhoto = String(item.photo || '').trim().slice(0, 500000);
          const parsedAge = Number(item.age);
          const validAge =
            Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99
              ? Math.round(parsedAge)
              : undefined;
          return {
            id:
              incomingId ||
              existingMatch?.id ||
              `plr_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            photo: incomingPhoto || existingMatch?.photo || '',
            batch: String(item.batch || existingMatch?.batch || 'General').trim().slice(0, 40) || 'General',
            category: String(item.category || existingMatch?.category || 'All-Rounder').trim().slice(0, 40) || 'All-Rounder',
            basePrice,
            status,
            ...(status === 'sold' && resolvedTeamId
              ? { soldToTeamId: resolvedTeamId, soldPrice: soldPrice ?? 0 }
              : {}),
            jerseyNumber: item.jerseyNumber
              ? String(item.jerseyNumber).trim().slice(0, 10)
              : existingMatch?.jerseyNumber,
            jerseyName: item.jerseyName
              ? String(item.jerseyName).trim().slice(0, 40)
              : existingMatch?.jerseyName,
            jerseySize: item.jerseySize
              ? String(item.jerseySize).trim().slice(0, 10)
              : existingMatch?.jerseySize,
            age: validAge ?? existingMatch?.age,
            playingStyle: item.playingStyle
              ? String(item.playingStyle).trim().slice(0, 60)
              : existingMatch?.playingStyle,
            mobileNumber: item.mobileNumber
              ? String(item.mobileNumber).trim().slice(0, 24)
              : existingMatch?.mobileNumber,
            registrationCode: incomingRegCode || existingMatch?.registrationCode,
            registeredAt:
              Number.isFinite(Number(item.registeredAt)) && Number(item.registeredAt) > 0
                ? Math.round(Number(item.registeredAt))
                : existingMatch?.registeredAt,
            notes: item.notes ? String(item.notes).trim().slice(0, 180) : existingMatch?.notes,
            lotOrder: idx + 1,
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      if (normalized.length === 0) {
        return { ok: false, error: 'Imported rows did not contain valid player names.' };
      }

      if (mode === 'replace') {
        state.players = normalized;
        state.auction = {
          status: 'idle',
          currentPlayerId: null,
          currentBid: 0,
          highestBidderTeamId: null,
          timerSeconds: state.settings.defaultTimerSeconds,
          timerDuration: state.settings.defaultTimerSeconds,
          lastStampTeamId: null,
          lastStampAmount: 0,
          bids: [],
        };
        recalculateTeamPurses();
        pushLog('import', `Replaced roster with ${normalized.length} imported player(s).`);
      } else {
        const existingKeys = new Set(
          state.players.map((p) => `${p.name.toLowerCase()}::${p.batch.toLowerCase()}`),
        );
        const startOrder = state.players.length + 1;
        let added = 0;
        for (const p of normalized) {
          const key = `${p.name.toLowerCase()}::${p.batch.toLowerCase()}`;
          if (!existingKeys.has(key)) {
            p.lotOrder = startOrder + added;
            state.players.push(p);
            existingKeys.add(key);
            added += 1;
          }
        }
        pushLog(
          'import',
          `Merged ${added} new player(s) (${normalized.length - added} duplicate skipped).`,
        );
      }
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:add': {
      const name = String(payload.name || '').trim().slice(0, 80);
      if (!name) return { ok: false, error: 'Player name is required.' };
      const basePrice = Math.max(0, Math.round(Number(payload.basePrice) || 1000));
      const initialStatus =
        payload.status === 'pool' || payload.status === 'pending' || payload.autoApprove === false
          ? 'pool'
          : 'available';
      const roleOrCategory = String(payload.category ?? payload.role ?? 'All-Rounder')
        .trim()
        .slice(0, 40);
      const photoValue = String(payload.photo ?? payload.photoUrl ?? '')
        .trim()
        .slice(0, 500000);
      const newPlayer: PlayerProfile = {
        id: `plr_${crypto.randomUUID()}`,
        name,
        photo: photoValue,
        batch: String(payload.batch || 'General').trim().slice(0, 40) || 'General',
        category: roleOrCategory || 'All-Rounder',
        basePrice,
        status: initialStatus,
        jerseyNumber: payload.jerseyNumber ? String(payload.jerseyNumber).trim().slice(0, 10) : undefined,
        jerseyName: payload.jerseyName ? String(payload.jerseyName).trim().slice(0, 40) : undefined,
        jerseySize: payload.jerseySize ? String(payload.jerseySize).trim().slice(0, 10) : undefined,
        age: Number.isFinite(Number(payload.age)) && Number(payload.age) >= 8 && Number(payload.age) <= 99
          ? Math.round(Number(payload.age))
          : undefined,
        playingStyle: payload.playingStyle ? String(payload.playingStyle).trim().slice(0, 60) : undefined,
        mobileNumber: payload.mobileNumber ? String(payload.mobileNumber).trim().slice(0, 24) : undefined,
        registrationCode: payload.registrationCode
          ? String(payload.registrationCode).trim().slice(0, 24)
          : undefined,
        registeredAt: Date.now(),
        notes: payload.notes ? String(payload.notes).trim().slice(0, 180) : undefined,
        lotOrder: state.players.length + 1,
      };
      state.players.push(newPlayer);
      pushLog(
        'system',
        initialStatus === 'pool'
          ? `Registered ${newPlayer.name} (${newPlayer.category}) — pending approval.`
          : `Added ${newPlayer.name} (${newPlayer.category}) directly to live auction pool.`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:toggle_approval': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (target.status === 'live' || target.status === 'sold') {
        return { ok: false, error: 'Cannot change approval for a live or sold player.' };
      }
      const nextApproved =
        typeof payload.approved === 'boolean' ? payload.approved : target.status === 'pool';
      target.status = nextApproved ? 'available' : 'pool';
      pushLog(
        'system',
        nextApproved
          ? `Approved ${target.name} into the live auction pool.`
          : `Moved ${target.name} back to pending registration (pool).`,
      );
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:approve_all': {
      let approvedCount = 0;
      for (const p of state.players) {
        if (p.status === 'pool') {
          p.status = 'available';
          approvedCount += 1;
        }
      }
      if (approvedCount > 0) {
        pushLog('system', `Approved ${approvedCount} registered player(s) into live auction pool.`);
        schedulePersist();
        broadcastState();
      }
      return { ok: true };
    }

    case 'players:delete': {
      const playerId = String(payload.playerId || '');
      if (state.auction.currentPlayerId === playerId) {
        return { ok: false, error: 'Clear this player from the live stage before deleting.' };
      }
      state.players = state.players.filter((p) => p.id !== playerId);
      recalculateTeamPurses();
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:reset_status': {
      const playerId = String(payload.playerId || '');
      const target = state.players.find((p) => p.id === playerId);
      if (!target) return { ok: false, error: 'Player not found.' };
      if (state.auction.currentPlayerId === playerId) {
        return { ok: false, error: 'Clear player from live stage before resetting.' };
      }
      target.status = 'available';
      target.soldPrice = undefined;
      target.soldToTeamId = undefined;
      recalculateTeamPurses();
      pushLog('system', `Reset ${target.name} back to Available pool.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'players:batch_update_squad': {
      const updates = Array.isArray(payload.updates) ? payload.updates : [];
      if (updates.length === 0) {
        return { ok: false, error: 'No squad player updates provided.' };
      }
      let updatedCount = 0;
      for (const raw of updates) {
        const item = raw as Record<string, unknown>;
        const playerId = String(item.id || '');
        const target = state.players.find((p) => p.id === playerId);
        if (!target) continue;

        if (typeof item.name === 'string' && item.name.trim()) {
          target.name = item.name.trim().slice(0, 80);
        }
        if (typeof item.batch === 'string' && item.batch.trim()) {
          target.batch = item.batch.trim().slice(0, 40);
        }
        if (typeof item.category === 'string' && item.category.trim()) {
          target.category = item.category.trim().slice(0, 40);
        }
        if (item.playingStyle !== undefined) {
          const cleanStyle = String(item.playingStyle || '').trim().slice(0, 60);
          target.playingStyle = cleanStyle || undefined;
        }
        if (item.jerseyNumber !== undefined) {
          const cleanJersey = String(item.jerseyNumber || '').trim().slice(0, 10);
          target.jerseyNumber = cleanJersey || undefined;
        }
        if (item.jerseyName !== undefined) {
          const cleanJerseyName = String(item.jerseyName || '').trim().slice(0, 40);
          target.jerseyName = cleanJerseyName || undefined;
        }
        if (item.jerseySize !== undefined) {
          const cleanSize = String(item.jerseySize || '').trim().slice(0, 10);
          target.jerseySize = cleanSize || undefined;
        }
        if (item.age !== undefined) {
          const parsedAge = Math.round(Number(item.age));
          target.age = Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99 ? parsedAge : undefined;
        }
        if (item.mobileNumber !== undefined) {
          const cleanMobile = String(item.mobileNumber || '').trim().slice(0, 24);
          target.mobileNumber = cleanMobile || undefined;
        }
        if (item.notes !== undefined) {
          const cleanNotes = String(item.notes || '').trim().slice(0, 180);
          target.notes = cleanNotes || undefined;
        }
        if (item.soldPrice !== undefined && target.status === 'sold') {
          const priceNum = Math.round(Number(item.soldPrice));
          if (Number.isFinite(priceNum) && priceNum >= 0) {
            target.soldPrice = priceNum;
          }
        }
        updatedCount += 1;
      }

      if (updatedCount === 0) {
        return { ok: false, error: 'No matching players were updated.' };
      }

      recalculateTeamPurses();
      const teamName = typeof payload.teamName === 'string' && payload.teamName.trim()
        ? payload.teamName.trim()
        : 'squad';
      pushLog('system', `Host updated ${updatedCount} player card detail(s) for ${teamName}.`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:upsert': {
      const id = payload.id ? String(payload.id) : `team_${crypto.randomUUID()}`;
      const name = String(payload.name || '').trim().slice(0, 50);
      const rawShort = payload.shortCode ?? payload.shortName ?? '';
      const shortCode = String(rawShort).trim().toUpperCase().slice(0, 4);
      const color = String(payload.color || '#EAB308').trim();
      const logo = String(payload.logo || '').trim().slice(0, 350000);
      const rawPurse = payload.purseTotal ?? payload.purse;
      const purseTotal = Math.max(1000, Math.round(Number(rawPurse) || 50000));
      const rawMax = payload.maxSquadSize ?? payload.maxPlayers;
      const maxSquadSize = Math.max(1, Math.min(30, Math.round(Number(rawMax) || 15)));
      let managerPin = String(payload.managerPin || '').trim().slice(0, 20);

      if (!managerPin) {
        const usedPins = new Set(state.teams.map((t) => t.managerPin).filter(Boolean));
        let candidate = 1001 + state.teams.length;
        while (usedPins.has(String(candidate))) {
          candidate += 1;
        }
        managerPin = String(candidate);
      }

      if (!name || !shortCode) {
        return { ok: false, error: 'Team name and short code are required.' };
      }

      const duplicatePin = state.teams.find((t) => t.id !== id && t.managerPin === managerPin);
      if (duplicatePin) {
        return { ok: false, error: `PIN is already assigned to ${duplicatePin.name}.` };
      }

      const existing = state.teams.find((t) => t.id === id);
      if (!existing) {
        const duplicateTeam = state.teams.find(
          (t) =>
            t.shortCode === shortCode &&
            t.name.trim().toLowerCase() === name.toLowerCase(),
        );
        if (duplicateTeam) {
          return {
            ok: false,
            error: `Team "${name}" (${shortCode}) already exists.`,
          };
        }
      }
      if (existing) {
        existing.name = name;
        existing.shortCode = shortCode;
        existing.color = color;
        existing.logo = logo || undefined;
        existing.purseTotal = purseTotal;
        existing.maxSquadSize = maxSquadSize;
        existing.managerPin = managerPin;
      } else {
        state.teams.push({
          id,
          name,
          shortCode,
          color,
          logo: logo || undefined,
          purseTotal,
          purseRemaining: purseTotal,
          maxSquadSize,
          managerPin,
          players: [],
        });
      }
      recalculateTeamPurses();
      pushLog('system', `Updated team configuration for ${name} (${shortCode}).`);
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:delete': {
      const teamId = String(payload.teamId || '');
      if (state.teams.length <= 2) {
        return { ok: false, error: 'At least 2 teams must remain configured.' };
      }
      if (state.auction.highestBidderTeamId === teamId) {
        return { ok: false, error: 'Cannot delete a team holding the active bid.' };
      }
      for (const p of state.players) {
        if (p.soldToTeamId === teamId) {
          p.status = 'available';
          p.soldPrice = undefined;
          p.soldToTeamId = undefined;
        }
      }
      state.teams = state.teams.filter((t) => t.id !== teamId);
      recalculateTeamPurses();
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'teams:import': {
      const incoming = Array.isArray(payload.teams) ? payload.teams : [];
      const mode = payload.mode === 'replace' ? 'replace' : 'merge';
      if (incoming.length === 0) {
        return { ok: false, error: 'No valid team records provided.' };
      }

      const DEFAULT_COLORS = [
        '#EAB308',
        '#3B82F6',
        '#10B981',
        '#F43F5E',
        '#8B5CF6',
        '#F97316',
        '#06B6D4',
      ];
      const usedPins = new Set<string>(
        mode === 'replace'
          ? []
          : state.teams.map((t) => t.managerPin).filter((p): p is string => Boolean(p)),
      );
      let nextPinCandidate = 1001;
      const allocatePin = (preferred?: string): string => {
        const cleanPref = String(preferred || '').trim().slice(0, 20);
        if (cleanPref && !usedPins.has(cleanPref)) {
          usedPins.add(cleanPref);
          return cleanPref;
        }
        while (usedPins.has(String(nextPinCandidate))) {
          nextPinCandidate += 1;
        }
        const assigned = String(nextPinCandidate);
        usedPins.add(assigned);
        nextPinCandidate += 1;
        return assigned;
      };

      const normalized: Team[] = incoming
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 50);
          if (!name) return null;
          const rawShort = String(item.shortCode ?? item.shortName ?? '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4);
          const fallbackShort = name
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase()
            .slice(0, 3) || `T${idx + 1}`;
          const shortCode = rawShort || fallbackShort;
          const rawPurse = Number(item.purseTotal ?? item.purse);
          const purseTotal =
            Number.isFinite(rawPurse) && rawPurse >= 1000 ? Math.round(rawPurse) : 50000;
          const rawMax = Number(item.maxSquadSize ?? item.maxPlayers);
          const maxSquadSize =
            Number.isFinite(rawMax) && rawMax >= 1 ? Math.min(30, Math.round(rawMax)) : 15;
          const rawColor = String(item.color || '').trim();
          const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
            ? rawColor
            : DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const logo = String(item.logo || '').trim().slice(0, 350000) || undefined;
          const managerPin = allocatePin(
            item.managerPin ? String(item.managerPin) : undefined,
          );
          return {
            id: `team_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            shortCode,
            color,
            logo,
            purseTotal,
            purseRemaining: purseTotal,
            maxSquadSize,
            managerPin,
            players: [],
          } satisfies Team;
        })
        .filter((t): t is NonNullable<typeof t> => t !== null);

      if (normalized.length === 0) {
        return { ok: false, error: 'Imported team rows did not contain valid names.' };
      }

      if (mode === 'replace') {
        if (normalized.length < 2) {
          return { ok: false, error: 'At least 2 teams are required when replacing franchises.' };
        }
        // Preserve sold player assignments by re-linking old team ID -> new team ID via shortCode or name
        const oldTeamById = new Map(state.teams.map((t) => [t.id, t]));
        const newTeamByShort = new Map(
          normalized.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
        );
        const newTeamByName = new Map(
          normalized.map((t) => [t.name.trim().toLowerCase(), t.id]),
        );

        let preservedSales = 0;
        let releasedSales = 0;
        for (const p of state.players) {
          if (p.status === 'sold' && p.soldToTeamId) {
            const oldTeam = oldTeamById.get(p.soldToTeamId);
            const matchedNewId =
              (oldTeam && newTeamByShort.get(oldTeam.shortCode.trim().toUpperCase())) ||
              (oldTeam && newTeamByName.get(oldTeam.name.trim().toLowerCase())) ||
              (normalized.some((t) => t.id === p.soldToTeamId) ? p.soldToTeamId : undefined);
            if (matchedNewId) {
              p.soldToTeamId = matchedNewId;
              preservedSales += 1;
            } else {
              p.status = 'available';
              p.soldPrice = undefined;
              p.soldToTeamId = undefined;
              releasedSales += 1;
            }
          }
        }
        if (state.auction.highestBidderTeamId) {
          const oldLead = oldTeamById.get(state.auction.highestBidderTeamId);
          const matchedLead =
            (oldLead && newTeamByShort.get(oldLead.shortCode.trim().toUpperCase())) ||
            (oldLead && newTeamByName.get(oldLead.name.trim().toLowerCase()));
          if (matchedLead) {
            state.auction.highestBidderTeamId = matchedLead;
          } else {
            state.auction.highestBidderTeamId = null;
            state.auction.currentBid = 0;
            state.auction.bids = [];
          }
        }
        state.teams = normalized;
        recalculateTeamPurses();
        pushLog(
          'import',
          `Replaced franchises with ${normalized.length} imported team(s) (${preservedSales} sold assignment(s) preserved${releasedSales > 0 ? `, ${releasedSales} released` : ''}).`,
        );
      } else {
        const existingNames = new Set(state.teams.map((t) => t.name.trim().toLowerCase()));
        let added = 0;
        for (const team of normalized) {
          const key = team.name.trim().toLowerCase();
          if (!existingNames.has(key)) {
            state.teams.push(team);
            existingNames.add(key);
            added += 1;
          }
        }
        recalculateTeamPurses();
        pushLog(
          'import',
          `Merged ${added} new team(s) (${normalized.length - added} duplicate skipped).`,
        );
      }

      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:restore_archive': {
      const incomingTeams = Array.isArray(payload.teams) ? payload.teams : [];
      const incomingPlayers = Array.isArray(payload.players) ? payload.players : [];
      if (incomingTeams.length < 2 || incomingPlayers.length === 0) {
        return {
          ok: false,
          error: 'Archive must include at least 2 teams and 1 player to restore.',
        };
      }

      const DEFAULT_COLORS = [
        '#EAB308',
        '#3B82F6',
        '#10B981',
        '#F43F5E',
        '#8B5CF6',
        '#F97316',
        '#06B6D4',
      ];
      const usedPins = new Set<string>();
      let nextPinCandidate = 1001;
      const allocatePin = (preferred?: string): string => {
        const cleanPref = String(preferred || '').trim().slice(0, 20);
        if (cleanPref && !usedPins.has(cleanPref)) {
          usedPins.add(cleanPref);
          return cleanPref;
        }
        while (usedPins.has(String(nextPinCandidate))) {
          nextPinCandidate += 1;
        }
        const assigned = String(nextPinCandidate);
        usedPins.add(assigned);
        nextPinCandidate += 1;
        return assigned;
      };

      const restoredTeams: Team[] = incomingTeams
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 50);
          if (!name) return null;
          const shortCode =
            String(item.shortCode || '')
              .trim()
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '')
              .slice(0, 4) ||
            name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) ||
            `T${idx + 1}`;
          const existingMatch = state.teams.find(
            (t) =>
              t.id === item.id ||
              t.shortCode.trim().toUpperCase() === shortCode ||
              t.name.trim().toLowerCase() === name.toLowerCase(),
          );
          const rawPurse = Number(item.purseTotal ?? 50000);
          const purseTotal =
            Number.isFinite(rawPurse) && rawPurse >= 1000 ? Math.round(rawPurse) : 50000;
          const rawMax = Number(item.maxSquadSize ?? 15);
          const maxSquadSize =
            Number.isFinite(rawMax) && rawMax >= 1 ? Math.min(30, Math.round(rawMax)) : 15;
          const rawColor = String(item.color || existingMatch?.color || '').trim();
          const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
            ? rawColor
            : DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const managerPin = allocatePin(
            item.managerPin ? String(item.managerPin) : existingMatch?.managerPin,
          );
          const incomingLogo = String(item.logo || '').trim().slice(0, 350000);
          const id =
            existingMatch?.id ||
            (typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 128)
              : `team_${Date.now()}_${idx}`);
          return {
            id,
            name,
            shortCode,
            color,
            logo: incomingLogo || existingMatch?.logo || undefined,
            purseTotal,
            purseRemaining: purseTotal,
            maxSquadSize,
            managerPin,
            players: [],
          } satisfies Team;
        })
        .filter((t): t is NonNullable<typeof t> => t !== null);

      const teamIdByShort = new Map(
        restoredTeams.map((t) => [t.shortCode.trim().toUpperCase(), t.id]),
      );
      const validTeamIds = new Set(restoredTeams.map((t) => t.id));
      const existingPlayerById = new Map(state.players.map((p) => [p.id, p]));
      const existingPlayerByRegCode = new Map(
        state.players
          .filter((p) => p.registrationCode)
          .map((p) => [p.registrationCode!.trim().toUpperCase(), p]),
      );
      const existingPlayerByName = new Map(
        state.players.map((p) => [p.name.trim().toLowerCase(), p]),
      );

      const restoredPlayers: PlayerProfile[] = incomingPlayers
        .map((raw, idx) => {
          const item = raw as Record<string, unknown>;
          const name = String(item.name || '').trim().slice(0, 80);
          if (!name) return null;
          const incomingId = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 128) : '';
          const incomingRegCode = item.registrationCode ? String(item.registrationCode).trim().slice(0, 24) : '';
          const existingMatch =
            (incomingId && existingPlayerById.get(incomingId)) ||
            (incomingRegCode && existingPlayerByRegCode.get(incomingRegCode.toUpperCase())) ||
            existingPlayerByName.get(name.toLowerCase());
          const basePriceRaw = Number(item.basePrice);
          const basePrice =
            Number.isFinite(basePriceRaw) && basePriceRaw >= 0 ? Math.round(basePriceRaw) : 1000;
          const rawStatus = String(item.status || 'available');
          let status: PlayerProfile['status'] = [
            'pool',
            'available',
            'live',
            'sold',
            'unsold',
          ].includes(rawStatus)
            ? (rawStatus as PlayerProfile['status'])
            : 'available';
          const rawShort = item.soldToTeamShort
            ? String(item.soldToTeamShort).trim().toUpperCase()
            : '';
          const rawTeamId = item.soldToTeamId ? String(item.soldToTeamId).trim() : '';
          const soldToTeamId =
            (rawShort && teamIdByShort.get(rawShort)) ||
            (rawTeamId && validTeamIds.has(rawTeamId) ? rawTeamId : undefined);
          const soldPriceRaw = Number(item.soldPrice);
          const soldPrice =
            status === 'sold' && soldToTeamId && Number.isFinite(soldPriceRaw) && soldPriceRaw >= 0
              ? Math.round(soldPriceRaw)
              : undefined;
          if (status === 'sold' && !soldToTeamId) {
            status = 'available';
          }
          if (status === 'live') {
            status = 'available';
          }
          const incomingPhoto = String(item.photo || '').trim().slice(0, 500000);
          const photo = incomingPhoto || existingMatch?.photo || '';
          const parsedAge = Number(item.age);
          const validAge =
            Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99
              ? Math.round(parsedAge)
              : undefined;
          return {
            id: incomingId || existingMatch?.id || `plr_${Date.now()}_${idx}`,
            name,
            photo,
            batch: String(item.batch || existingMatch?.batch || 'General').trim().slice(0, 40) || 'General',
            category: String(item.category || existingMatch?.category || 'All-Rounder').trim().slice(0, 40) || 'All-Rounder',
            basePrice,
            status,
            ...(status === 'sold' && soldToTeamId
              ? { soldToTeamId, soldPrice: soldPrice ?? 0 }
              : {}),
            jerseyNumber: item.jerseyNumber
              ? String(item.jerseyNumber).trim().slice(0, 10)
              : existingMatch?.jerseyNumber,
            jerseyName: item.jerseyName
              ? String(item.jerseyName).trim().slice(0, 40)
              : existingMatch?.jerseyName,
            jerseySize: item.jerseySize
              ? String(item.jerseySize).trim().slice(0, 10)
              : existingMatch?.jerseySize,
            age: validAge ?? existingMatch?.age,
            playingStyle: item.playingStyle
              ? String(item.playingStyle).trim().slice(0, 60)
              : existingMatch?.playingStyle,
            mobileNumber: item.mobileNumber
              ? String(item.mobileNumber).trim().slice(0, 24)
              : existingMatch?.mobileNumber,
            registrationCode: incomingRegCode || existingMatch?.registrationCode,
            registeredAt:
              Number.isFinite(Number(item.registeredAt)) && Number(item.registeredAt) > 0
                ? Math.round(Number(item.registeredAt))
                : existingMatch?.registeredAt,
            notes: item.notes ? String(item.notes).trim().slice(0, 180) : existingMatch?.notes,
            lotOrder: idx + 1,
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      state.teams = restoredTeams;
      state.players = restoredPlayers;
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      recalculateTeamPurses();
      const soldCount = restoredPlayers.filter((p) => p.status === 'sold').length;
      pushLog(
        'import',
        `Restored archive with ${restoredTeams.length} team(s) and ${restoredPlayers.length} player(s) (${soldCount} sold assignment(s) restored).`,
      );
      saveStateImmediate(state);
      broadcastState();
      return { ok: true };
    }

    case 'settings:update': {
      if (typeof payload.tournamentName === 'string' && payload.tournamentName.trim()) {
        state.settings.tournamentName = payload.tournamentName.trim().slice(0, 80);
      }
      if (typeof payload.currencySymbol === 'string' && payload.currencySymbol.trim()) {
        state.settings.currencySymbol = payload.currencySymbol.trim().slice(0, 4);
      }
      if (payload.defaultTimerSeconds !== undefined) {
        const secs = Math.max(5, Math.min(120, Math.round(Number(payload.defaultTimerSeconds))));
        if (Number.isFinite(secs)) {
          state.settings.defaultTimerSeconds = secs;
        }
      }
      if (payload.bidResetSeconds !== undefined) {
        const resetSecs = Math.max(5, Math.min(60, Math.round(Number(payload.bidResetSeconds))));
        if (Number.isFinite(resetSecs)) {
          state.settings.bidResetSeconds = resetSecs;
        }
      }
      if (typeof payload.allowManagerSelfBid === 'boolean') {
        state.settings.allowManagerSelfBid = payload.allowManagerSelfBid;
      }
      if (typeof payload.reserveMinBasePerSlot === 'boolean') {
        state.settings.reserveMinBasePerSlot = payload.reserveMinBasePerSlot;
      }
      if (typeof payload.autoHammerOnExpiry === 'boolean') {
        state.settings.autoHammerOnExpiry = payload.autoHammerOnExpiry;
      }
      if (typeof payload.registrationOpen === 'boolean') {
        state.settings.registrationOpen = payload.registrationOpen;
      }
      if (payload.maxRegistrations !== undefined) {
        const cap = Math.max(10, Math.min(500, Math.round(Number(payload.maxRegistrations))));
        if (Number.isFinite(cap)) {
          state.settings.maxRegistrations = cap;
        }
      }
      let brandingChanged = false;
      if (typeof payload.leagueLogo === 'string') {
        const cleanLogo = payload.leagueLogo.trim();
        if (cleanLogo && !cleanLogo.startsWith('data:image/') && !/^https?:\/\//i.test(cleanLogo)) {
          return {
            ok: false,
            error: 'League logo must be a persistent image data URL or http(s) URL (blob URLs are not allowed).',
          };
        }
        if (cleanLogo.length > 500000) {
          return { ok: false, error: 'League logo image is too large. Please upload a smaller image.' };
        }
        state.settings.leagueLogo = cleanLogo;
        brandingChanged = true;
      }
      if (typeof payload.cardHeaderTitle === 'string') {
        const cleanHeader = payload.cardHeaderTitle.trim().slice(0, 40);
        state.settings.cardHeaderTitle = cleanHeader || 'PLAYER PROFILE';
        brandingChanged = true;
      }
      if (typeof payload.cardStampText === 'string') {
        const cleanStamp = payload.cardStampText.trim().slice(0, 36);
        state.settings.cardStampText = cleanStamp || 'PLAYER CONFIRMED';
        brandingChanged = true;
      }
      if (Array.isArray(payload.bidIncrements)) {
        const cleaned = payload.bidIncrements
          .map((n) => Math.round(Number(n)))
          .filter((n) => Number.isFinite(n) && n > 0)
          .slice(0, 5);
        if (cleaned.length > 0) {
          state.settings.bidIncrements = cleaned;
        }
      }
      if (brandingChanged) {
        saveStateImmediate(state);
      } else {
        schedulePersist();
      }
      broadcastState();
      return { ok: true };
    }

    case 'pins:update': {
      const hostPin = String(payload.hostPin || '').trim();
      const stagePin = String(payload.stagePin || '').trim();
      const viewerPin = String(payload.viewerPin || '').trim();
      if (hostPin.length < 4 || stagePin.length < 4 || viewerPin.length < 4) {
        return { ok: false, error: 'All role PINs must be at least 4 characters.' };
      }
      state.pins = { hostPin, stagePin, viewerPin };
      state.usingDefaultPins =
        hostPin === '2026' && stagePin === '8888' && viewerPin === '1111';
      pushLog('auth', 'Host Admin updated system role access PIN codes.');
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    case 'auction:reset_all': {
      for (const p of state.players) {
        p.status = 'available';
        p.soldPrice = undefined;
        p.soldToTeamId = undefined;
      }
      recalculateTeamPurses();
      state.auction = {
        status: 'idle',
        currentPlayerId: null,
        currentBid: 0,
        highestBidderTeamId: null,
        timerSeconds: state.settings.defaultTimerSeconds,
        timerDuration: state.settings.defaultTimerSeconds,
        lastStampTeamId: null,
        lastStampAmount: 0,
        bids: [],
      };
      pushLog('system', 'All player sales and team purses were reset for a fresh auction.');
      schedulePersist();
      broadcastState();
      return { ok: true };
    }

    default:
      return { ok: false, error: `Unknown command: ${type}` };
  }
}

async function startServer() {
  const app = express();
  app.use('/api/ai', express.json({ limit: '25mb' }));
  app.use(express.json({ limit: '16mb' }));

  app.post('/api/ai/transcribe', async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || (verified.role !== 'host' && verified.role !== 'manager')) {
      res.status(401).json({ error: 'Host Admin or Team Manager sign-in required for audio transcription.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Server GEMINI_API_KEY is not configured.' });
      return;
    }

    const body = req.body as {
      audioBase64?: string;
      mimeType?: string;
      contextPrompt?: string;
    };
    const rawAudio = String(body.audioBase64 || '').trim();
    const base64AudioData = rawAudio.replace(/^data:[^;]+;base64,/, '');
    if (!base64AudioData) {
      res.status(400).json({ error: 'Audio recording or file payload is required.' });
      return;
    }

    const rawMime = String(body.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
    const allowedMimes = new Set([
      'audio/webm',
      'audio/wav',
      'audio/x-wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/ogg',
      'audio/mp4',
      'audio/aac',
      'audio/flac',
    ]);
    const mimeType = allowedMimes.has(rawMime)
      ? rawMime === 'audio/x-wav'
        ? 'audio/wav'
        : rawMime
      : 'audio/webm';

    const promptText = String(body.contextPrompt || '').trim()
      ? `Transcribe this cricket player auction audio accurately. Context: ${String(body.contextPrompt).trim().slice(0, 200)}`
      : 'Transcribe this cricket player auction audio accurately in its spoken language(s), including player names, bid amounts, and notes.';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        store: false,
        input: [
          {
            type: 'audio',
            data: base64AudioData,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
      });

      const interactionObj = interaction as unknown as {
        output_text?: string;
        outputs?: Array<{ type?: string; text?: string }>;
      };
      const transcript =
        interactionObj.output_text ||
        interactionObj.outputs
          ?.filter((o) => o.type === 'text' && typeof o.text === 'string')
          .map((o) => o.text)
          .join('\n') ||
        '';

      res.json({
        transcript: transcript.trim(),
        model: 'gemini-3.5-transcribe',
      });
    } catch (err) {
      console.error('Gemini audio transcription failed:', err);
      const message =
        err instanceof Error ? err.message : 'Unable to transcribe audio with Gemini.';
      res.status(502).json({ error: message });
    }
  });

  const ALLOWED_WORKSPACE_HOSTS = new Set([
    'www.googleapis.com',
    'sheets.googleapis.com',
    'classroom.googleapis.com',
    'meet.googleapis.com',
    'chat.googleapis.com',
  ]);

  app.post('/api/workspace/proxy', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Google Workspace Bearer token is required.' });
      return;
    }

    const body = req.body as {
      url?: string;
      method?: string;
      payload?: unknown;
    };
    const rawUrl = String(body.url || '').trim();
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid Workspace API URL.' });
      return;
    }

    if (parsedUrl.protocol !== 'https:' || !ALLOWED_WORKSPACE_HOSTS.has(parsedUrl.hostname)) {
      res.status(403).json({ error: 'Target host is not in the Google Workspace API allowlist.' });
      return;
    }

    const method = String(body.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'POST') {
      res.status(405).json({ error: 'Only GET and POST methods are supported.' });
      return;
    }

    try {
      const upstream = await fetch(parsedUrl.toString(), {
        method,
        headers: {
          Authorization: authHeader,
          ...(body.payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body.payload !== undefined ? { body: JSON.stringify(body.payload) } : {}),
      });

      const contentType = upstream.headers.get('content-type') || 'text/plain; charset=utf-8';
      const text = await upstream.text();
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.send(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to contact Google Workspace API.';
      res.status(502).json({ error: `Workspace upstream error: ${msg}` });
    }
  });

  app.get('/api/bootstrap', (_req, res) => {
    const starterTeam = state.usingDefaultPins
      ? state.teams.find((t) => t.managerPin === '1001')
      : undefined;
    res.json({
      tournamentName: state.settings.tournamentName,
      teams: state.teams.map((t) => ({
        id: t.id,
        name: t.name,
        shortCode: t.shortCode,
        color: t.color,
        logo: t.logo,
      })),
      usingDefaultPins: state.usingDefaultPins,
      ...(starterTeam ? { starterTeamId: starterTeam.id } : {}),
      registrationOpen: state.settings.registrationOpen ?? true,
      registeredCount: state.players.length,
      maxRegistrations: state.settings.maxRegistrations ?? 100,
      leagueLogo: state.settings.leagueLogo || '',
      cardHeaderTitle: state.settings.cardHeaderTitle || 'PLAYER PROFILE',
      cardStampText: state.settings.cardStampText || 'PLAYER CONFIRMED',
    });
  });

  app.post('/api/register-player', (req, res) => {
    if (state.settings.registrationOpen === false) {
      res.status(403).json({ error: 'Player registration is currently closed by the Host Admin.' });
      return;
    }

    const maxRegs = state.settings.maxRegistrations ?? 100;
    if (state.players.length >= maxRegs) {
      res.status(403).json({
        error: `Registration limit reached (${state.players.length}/${maxRegs}). Contact the Host Admin if you need a slot.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 80);
    const batch = String(body.batch || 'General').trim().slice(0, 40) || 'General';
    const category = String(body.category ?? body.role ?? '').trim().slice(0, 40);
    const rawBasePrice = body.basePrice !== undefined && body.basePrice !== '' ? Number(body.basePrice) : 1000;
    const basePriceNum = Number.isFinite(rawBasePrice) && rawBasePrice >= 0 ? Math.round(rawBasePrice) : 1000;
    const photo = String(body.photo ?? body.photoUrl ?? '').trim().slice(0, 500000);
    const rawAge = body.age !== undefined && body.age !== '' ? Math.round(Number(body.age)) : NaN;
    const jerseyName = String(body.jerseyName || '').trim().slice(0, 40);
    const jerseyNumber = String(body.jerseyNumber || '').trim().slice(0, 10);
    const jerseySize = String(body.jerseySize || '').trim().toUpperCase().slice(0, 10);
    const mobileNumber = String(body.mobileNumber ?? body.phone ?? '').trim().slice(0, 24);
    const notes = body.notes ? String(body.notes).trim().slice(0, 180) : undefined;

    if (!name) {
      res.status(400).json({ error: 'Player full name is required.' });
      return;
    }
    if (body.age !== undefined && body.age !== '' && (!Number.isFinite(rawAge) || rawAge < 8 || rawAge > 99)) {
      res.status(400).json({ error: 'Please enter a valid age between 8 and 99.' });
      return;
    }
    if (!category) {
      res.status(400).json({ error: 'Playing category is required.' });
      return;
    }
    if (!jerseySize) {
      res.status(400).json({ error: 'Jersey size is required.' });
      return;
    }
    if (!jerseyNumber) {
      res.status(400).json({ error: 'Jersey number is required.' });
      return;
    }
    const digitsOnly = mobileNumber.replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      res.status(400).json({ error: 'Please enter a valid mobile number (8–15 digits) for registration confirmation.' });
      return;
    }

    const normPhone = digitsOnly.replace(/^880/, '0');
    const isDuplicatePhone = state.players.some((p) => {
      const existingDigits = (p.mobileNumber || '').replace(/\D/g, '').replace(/^880/, '0');
      return existingDigits.length >= 8 && existingDigits === normPhone;
    });
    if (isDuplicatePhone) {
      res.status(409).json({
        error: 'This mobile number is already registered for this tournament. Contact the Host Admin to update your entry.',
      });
      return;
    }

    const usedCodes = new Set(
      state.players.map((p) => (p.registrationCode || '').toUpperCase()).filter(Boolean),
    );
    let registrationCode = `ZBSM-${Math.floor(1000 + Math.random() * 9000)}`;
    for (let attempt = 0; attempt < 25 && usedCodes.has(registrationCode); attempt += 1) {
      registrationCode = `ZBSM-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    if (usedCodes.has(registrationCode)) {
      registrationCode = `ZBSM-${state.players.length + 10001}`;
    }

    const registeredAt = Date.now();
    const newPlayer: PlayerProfile = {
      id: `plr_${crypto.randomUUID()}`,
      name,
      photo,
      batch,
      category,
      basePrice: basePriceNum,
      status: 'pool',
      age: Number.isFinite(rawAge) ? rawAge : undefined,
      jerseyName: jerseyName || undefined,
      jerseyNumber,
      jerseySize,
      mobileNumber,
      registrationCode,
      registeredAt,
      notes,
      lotOrder: state.players.length + 1,
    };

    state.players.push(newPlayer);
    pushLog(
      'system',
      `New registration: ${newPlayer.name} (${newPlayer.category}) — pending approval.`,
    );
    saveStateImmediate(state);
    broadcastState();
    res.status(201).json({
      ok: true,
      registrationCode,
      registeredCount: state.players.length,
      maxRegistrations: maxRegs,
      player: {
        id: newPlayer.id,
        registrationCode,
        registeredAt,
        name: newPlayer.name,
        age: newPlayer.age,
        batch: newPlayer.batch,
        category: newPlayer.category,
        jerseyName: newPlayer.jerseyName,
        jerseyNumber: newPlayer.jerseyNumber,
        jerseySize: newPlayer.jerseySize,
        mobileNumber: newPlayer.mobileNumber,
        photo: newPlayer.photo,
        basePrice: newPlayer.basePrice,
        notes: newPlayer.notes,
        status: newPlayer.status,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { role, pin, teamId } = req.body as {
      role?: RoleType;
      pin?: string;
      teamId?: string;
    };
    const cleanPin = String(pin || '').trim();
    if (!role || !cleanPin) {
      res.status(400).json({ error: 'Role and PIN code are required.' });
      return;
    }

    if (role === 'host') {
      if (!safeEqual(cleanPin, state.pins.hostPin)) {
        res.status(401).json({ error: 'Invalid Host Admin PIN.' });
        return;
      }
      const token = signToken({ role: 'host', iat: Date.now() });
      res.json({ token, role: 'host', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'stage') {
      if (!safeEqual(cleanPin, state.pins.stagePin)) {
        res.status(401).json({ error: 'Invalid Stage Display PIN.' });
        return;
      }
      const token = signToken({ role: 'stage', iat: Date.now() });
      res.json({ token, role: 'stage', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'viewer') {
      if (!safeEqual(cleanPin, state.pins.viewerPin)) {
        res.status(401).json({ error: 'Invalid Public Viewer PIN.' });
        return;
      }
      const token = signToken({ role: 'viewer', iat: Date.now() });
      res.json({ token, role: 'viewer', authenticatedAt: Date.now() });
      return;
    }

    if (role === 'manager') {
      let matchedTeam: Team | undefined;
      if (teamId) {
        const candidate = state.teams.find((t) => t.id === teamId);
        if (candidate && candidate.managerPin && safeEqual(cleanPin, candidate.managerPin)) {
          matchedTeam = candidate;
        }
      } else {
        matchedTeam = state.teams.find(
          (t) => t.managerPin && safeEqual(cleanPin, t.managerPin),
        );
      }
      if (!matchedTeam) {
        res.status(401).json({ error: 'Invalid Team Manager PIN for selected team.' });
        return;
      }
      const token = signToken({ role: 'manager', teamId: matchedTeam.id, iat: Date.now() });
      res.json({
        token,
        role: 'manager',
        teamId: matchedTeam.id,
        teamName: matchedTeam.name,
        authenticatedAt: Date.now(),
      });
      return;
    }

    res.status(400).json({ error: 'Unsupported role.' });
  });

  app.get('/api/photos/:id', (req, res) => {
    const rawId = String(req.params.id || '').trim();
    if (!rawId || rawId.length > 128) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    const player = state.players.find((p) => p.id === rawId);
    const photo = player?.photo?.trim() || '';
    if (!photo) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    if (/^https?:\/\//i.test(photo)) {
      res.redirect(302, photo);
      return;
    }
    const versionHash = shortPhotoHash(photo);
    const cacheKey = `${rawId}:${versionHash}`;
    let cached = photoBufferCache.get(cacheKey);
    if (!cached) {
      const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(photo);
      if (!match) {
        res.status(404).json({ error: 'Photo not found.' });
        return;
      }
      const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
      cached = { mime, buffer: Buffer.from(match[2], 'base64') };
      if (photoBufferCache.size >= MAX_PHOTO_CACHE) {
        const oldestKey = photoBufferCache.keys().next().value;
        if (oldestKey) photoBufferCache.delete(oldestKey);
      }
      photoBufferCache.set(cacheKey, cached);
    }
    res.setHeader('Content-Type', cached.mime);
    res.setHeader(
      'Cache-Control',
      req.query.v ? 'public, max-age=86400, immutable' : 'public, max-age=300',
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(cached.buffer);
  });

  app.get('/api/export/roster.csv', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || (verified.role !== 'host' && verified.role !== 'manager')) {
      res.status(403).json({ error: 'Host Admin or Team Manager access required to export roster.' });
      return;
    }
    const isManager = verified.role === 'manager';
    if (isManager && !verified.teamId) {
      res.status(403).json({ error: 'Team assignment required to export squad.' });
      return;
    }
    const targetPlayers = isManager
      ? state.players.filter(
          (p) => p.status === 'sold' && String(p.soldToTeamId) === String(verified.teamId),
        )
      : state.players;
    const teamMap = new Map(state.teams.map((t) => [t.id, t.name]));
    const escCsv = (val: unknown): string => {
      let s = String(val ?? '').replace(/\r?\n/g, ' ');
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = [
      'Lot',
      'Reg Code',
      'Name',
      'Category',
      'Age',
      'Jersey Size',
      'Jersey Name',
      'Jersey Number',
      'Mobile Number',
      'Base Price',
      'Status',
      'Sold Team',
      'Sold Price',
      'Notes',
      'Registered At',
    ];
    const rows = targetPlayers.map((p) => [
      p.lotOrder,
      p.registrationCode || '',
      p.name,
      p.category,
      p.age ?? '',
      p.jerseySize || '',
      p.jerseyName || '',
      p.jerseyNumber || '',
      p.mobileNumber || '',
      p.basePrice,
      p.status,
      p.soldToTeamId ? teamMap.get(p.soldToTeamId) || '' : '',
      p.soldPrice ?? '',
      p.notes || '',
      p.registeredAt ? new Date(p.registeredAt).toISOString() : '',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escCsv).join(',')).join('\n');
    const filename = isManager ? 'zbsm-my-squad.csv' : 'zbsm-full-roster.csv';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(csv);
  });

  app.get('/api/export/backup.json', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'host') {
      res.status(403).json({ error: 'Host Admin access required to export full backup.' });
      return;
    }
    const backup = {
      exportedAt: Date.now(),
      settings: state.settings,
      teams: state.teams.map(({ managerPin: _pin, ...rest }) => rest),
      players: state.players,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zbsm-full-backup.json"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(JSON.stringify(backup));
  });

  app.get('/api/state', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Unauthorized session.' });
      return;
    }
    res.json(buildSnapshotForRole(verified.role, verified.teamId));
  });

  app.post('/api/action', (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Unauthorized session.' });
      return;
    }
    const { type, payload } = req.body as { type?: string; payload?: Record<string, unknown> };
    if (!type) {
      res.status(400).json({ error: 'Missing action type.' });
      return;
    }
    const result = handleAction(verified, type, payload || {});
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.json({ ok: true, snapshot: buildSnapshotForRole(verified.role, verified.teamId) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const token = url.searchParams.get('token');
    const verified = verifyToken(token);
    if (!verified) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    const client = ws as AuthenticatedSocket;
    client.clientId = crypto.randomUUID();
    client.role = verified.role;
    client.teamId = verified.teamId;
    client.isAlive = true;
    clients.add(client);

    client.send(
      JSON.stringify({
        type: 'state:sync',
        payload: buildSnapshotForRole(client.role, client.teamId),
      }),
    );
    broadcastState();

    client.on('pong', () => {
      client.isAlive = true;
    });

    client.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          payload?: Record<string, unknown>;
        };
        if (!msg || !msg.type) return;
        const result = handleAction(
          { role: client.role, teamId: client.teamId },
          msg.type,
          msg.payload || {},
        );
        if (!result.ok) {
          sendError(client, result.error);
        }
      } catch {
        sendError(client, 'Malformed WebSocket message.');
      }
    });

    client.on('close', () => {
      clients.delete(client);
      broadcastState();
    });
  });

  // Server-authoritative 1-second auction timer loop with automatic signing lock on expiry
  setInterval(() => {
    if (state.auction.status === 'bidding' && state.auction.timerSeconds > 0) {
      state.auction.timerSeconds -= 1;
      if (state.auction.timerSeconds === 0 && (state.settings.autoHammerOnExpiry ?? true)) {
        const player = state.players.find((p) => p.id === state.auction.currentPlayerId);
        const team = state.teams.find((t) => t.id === state.auction.highestBidderTeamId);
        if (player && team && state.auction.currentBid > 0) {
          player.status = 'sold';
          player.soldPrice = state.auction.currentBid;
          player.soldToTeamId = team.id;
          recalculateTeamPurses();
          state.auction.status = 'sold_stamp';
          state.auction.lastStampTeamId = team.id;
          state.auction.lastStampAmount = state.auction.currentBid;
          pushLog(
            'sold',
            `AUTO-SOLD (Timer Expired): ${player.name} locked to ${team.name} for ${state.settings.currencySymbol}${state.auction.currentBid.toLocaleString()}.`,
          );
          schedulePersist();
          broadcastState();
          return;
        }
        if (player) {
          player.status = 'unsold';
          player.soldPrice = undefined;
          player.soldToTeamId = undefined;
          recalculateTeamPurses();
          state.auction.status = 'unsold_stamp';
          state.auction.lastStampTeamId = null;
          state.auction.lastStampAmount = 0;
          pushLog('unsold', `AUTO-UNSOLD (Timer Expired): ${player.name} passed with no bids.`);
          schedulePersist();
          broadcastState();
          return;
        }
      }

      const tickMsg = JSON.stringify({
        type: 'timer:tick',
        timerSeconds: state.auction.timerSeconds,
      });
      for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(tickMsg);
        }
      }
      if (state.auction.timerSeconds === 0) {
        schedulePersist();
      }
    }
  }, 1000);

  // WebSocket keepalive heartbeat
  setInterval(() => {
    for (const client of clients) {
      if (!client.isAlive) {
        clients.delete(client);
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ZBSM Live Player Auction server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
```

## FILE: `src/App.tsx` (199 lines)

```tsx
import { useEffect, useState } from 'react';
import { useAuctionSync } from './hooks/useAuctionSync';
import { HostAdminView } from './components/HostAdminView';
import { LandingGatewayScreen } from './components/LandingGatewayScreen';
import { PublicViewerView } from './components/PublicViewerView';
import { RoleLoginScreen } from './components/RoleLoginScreen';
import { StageDisplayView } from './components/StageDisplayView';
import { StandaloneRegistrationPage } from './components/StandaloneRegistrationPage';
import { TeamManagerView } from './components/TeamManagerView';

type PublicRoute = 'landing' | 'register' | 'login';

function detectPublicRoute(): PublicRoute {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();

  if (
    path === '/register' ||
    path.endsWith('/register') ||
    params.get('register') === '1' ||
    params.get('mode') === 'register' ||
    params.get('page') === 'register' ||
    hash === '#register' ||
    hash === '#/register'
  ) {
    return 'register';
  }

  if (
    path === '/login' ||
    path.endsWith('/login') ||
    params.get('login') === '1' ||
    params.get('mode') === 'login' ||
    params.get('page') === 'login' ||
    hash === '#login' ||
    hash === '#/login'
  ) {
    return 'login';
  }

  return 'landing';
}

export default function App() {
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(() => detectPublicRoute());

  useEffect(() => {
    const syncRoute = () => setPublicRoute(detectPublicRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const openHomeGateway = () => {
    window.history.pushState({}, '', '/');
    setPublicRoute('landing');
  };

  const openStandaloneRegistration = () => {
    window.history.pushState({}, '', '/?register=1');
    setPublicRoute('register');
  };

  const openLoginScreen = () => {
    window.history.pushState({}, '', '/?login=1');
    setPublicRoute('login');
  };

  const {
    bootstrap,
    session,
    snapshot,
    connectionState,
    errorMessage,
    isLoggingIn,
    login,
    logout,
    sendAction,
    clearError,
  } = useAuctionSync();

  if (publicRoute === 'register') {
    return (
      <StandaloneRegistrationPage
        bootstrap={bootstrap}
        onExitToHome={openHomeGateway}
        onExitToLogin={openLoginScreen}
      />
    );
  }

  if (!session) {
    if (publicRoute === 'login') {
      return (
        <RoleLoginScreen
          bootstrap={bootstrap}
          isLoggingIn={isLoggingIn}
          errorMessage={errorMessage}
          onLogin={login}
          onClearError={clearError}
          onOpenRegistration={openStandaloneRegistration}
        />
      );
    }

    return (
      <LandingGatewayScreen
        bootstrap={bootstrap}
        onOpenRegistration={openStandaloneRegistration}
        onOpenLogin={openLoginScreen}
      />
    );
  }

  if (!snapshot) {
    return (
      <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-300">Connecting to live auction room...</p>
          <button
            type="button"
            onClick={() => {
              logout();
              openLoginScreen();
            }}
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
          >
            Switch Role / Back to Login
          </button>
        </div>
      </div>
    );
  }

  if (session.role === 'host') {
    return (
      <HostAdminView
        snapshot={snapshot}
        connectionState={connectionState}
        errorMessage={errorMessage}
        authToken={session?.token}
        onAction={sendAction}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
        onClearError={clearError}
        onOpenRegistrationPortal={openStandaloneRegistration}
      />
    );
  }

  if (session.role === 'manager' && session.teamId) {
    return (
      <TeamManagerView
        teamId={session.teamId}
        snapshot={snapshot}
        connectionState={connectionState}
        errorMessage={errorMessage}
        authToken={session.token}
        onAction={sendAction}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
        onClearError={clearError}
      />
    );
  }

  if (session.role === 'stage') {
    return (
      <StageDisplayView
        snapshot={snapshot}
        onLogout={() => {
          logout();
          openLoginScreen();
        }}
      />
    );
  }

  return (
    <PublicViewerView
      snapshot={snapshot}
      connectionState={connectionState}
      onLogout={() => {
        logout();
        openLoginScreen();
      }}
    />
  );
}
```

## FILE: `src/components/Auction3DShowcase.tsx` (717 lines)

```tsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, RotateCw, X } from 'lucide-react';
import { formatCurrency } from '../types/auction';

interface Auction3DShowcaseProps {
  tournamentName: string;
  currencySymbol: string;
  leadingTeamName?: string | null;
  currentBid?: number;
  currentPlayerName?: string | null;
  embedded?: boolean;
  onClose?: () => void;
}

type CameraPreset = 'hero' | 'trophy' | 'gavel' | 'top';
type TrophyFinish = 'gold' | 'platinum' | 'emerald';

function probeSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoft = /swiftshader|llvmpipe|softpipe|mesa|software/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

function createPlaqueCanvasTexture(
  tournamentName: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#9A6B16');
    grad.addColorStop(0.5, '#F6D365');
    grad.addColorStop(1, '#8D6114');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#3D2704';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 988, 220);

    ctx.fillStyle = '#1E1302';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 48px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(tournamentName.slice(0, 28).toUpperCase(), 512, 92);

    ctx.fillStyle = '#2E1E04';
    ctx.font = '600 34px "JetBrains Mono", monospace';
    ctx.fillText(subtitle.slice(0, 36), 512, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

const FINISH_PALETTES: Record<
  TrophyFinish,
  { primary: number; secondary: number; accent: number; label: string }
> = {
  gold: {
    primary: 0xf4c44e,
    secondary: 0xc98f1e,
    accent: 0xffe49e,
    label: 'Championship Gold',
  },
  platinum: {
    primary: 0xdce4ee,
    secondary: 0x8d99ae,
    accent: 0xf8fafc,
    label: 'Platinum Silver',
  },
  emerald: {
    primary: 0x10b981,
    secondary: 0xeab308,
    accent: 0x6ee7b7,
    label: 'Emerald Cup',
  },
};

export function Auction3DShowcase({
  tournamentName,
  currencySymbol,
  leadingTeamName,
  currentBid = 0,
  currentPlayerName,
  embedded = false,
  onClose,
}: Auction3DShowcaseProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsVisibleRef = useRef(true);

  const [controlsOpen, setControlsOpen] = useState(true);
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [finish, setFinish] = useState<TrophyFinish>('gold');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [turntable, setTurntable] = useState(true);

  const presetRef = useRef<CameraPreset>('hero');
  const finishRef = useRef<TrophyFinish>('gold');
  const explodeRef = useRef(0);
  const turntableRef = useRef(true);
  const sceneHooksRef = useRef<{
    applyPreset: (p: CameraPreset) => void;
    applyFinish: (f: TrophyFinish) => void;
  } | null>(null);

  useEffect(() => {
    presetRef.current = preset;
    sceneHooksRef.current?.applyPreset(preset);
  }, [preset]);

  useEffect(() => {
    finishRef.current = finish;
    sceneHooksRef.current?.applyFinish(finish);
  }, [finish]);

  useEffect(() => {
    explodeRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    turntableRef.current = turntable;
  }, [turntable]);

  useEffect(() => {
    controlsVisibleRef.current = controlsOpen;
  }, [controlsOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = probeSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(4.1, 2.7, 5.1);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x3b2c1a, 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    keyLight.position.set(4.5, 6.5, 4.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.35);
    rimLight.position.set(-4.5, 3.8, -3.6);
    scene.add(rimLight);

    let areaLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      areaLight = new THREE.RectAreaLight(0xffe6b3, 2.2, 4.5, 2.0);
      areaLight.position.set(0, 4.5, 3.2);
      areaLight.lookAt(0, 1.2, 0);
      scene.add(areaLight);
    }

    // Track disposables cleanly
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const obsidianMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.34,
        metalness: 0.15,
      }),
    );
    const darkWalnutMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2314,
        roughness: 0.48,
        metalness: 0.04,
      }),
    );
    const slatePodiumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2536,
        roughness: 0.62,
        metalness: 0.2,
      }),
    );
    const primaryMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].primary,
        roughness: 0.18,
        metalness: 0.94,
      }),
    );
    const secondaryMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].secondary,
        roughness: 0.28,
        metalness: 0.88,
      }),
    );
    const accentMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].accent,
        roughness: 0.12,
        metalness: 0.96,
      }),
    );
    const velvetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0f18,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );

    const subtitleText =
      currentPlayerName && currentBid > 0
        ? `${currentPlayerName} · ${formatCurrency(currentBid, currencySymbol)}${leadingTeamName ? ` (${leadingTeamName})` : ''}`
        : leadingTeamName
          ? `LEADING: ${leadingTeamName}`
          : 'OFFICIAL CHAMPIONSHIP TROPHY';
    const plaqueTex = createPlaqueCanvasTexture(
      tournamentName,
      subtitleText,
      renderer.capabilities.getMaxAnisotropy(),
    );
    textures.push(plaqueTex);
    const plaqueMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.25,
        metalness: 0.72,
      }),
    );

    // Stage Podium Group
    const stageGroup = new THREE.Group();
    const outerDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.0, 0.2, 64)), slatePodiumMat);
    outerDeck.position.y = -0.1;
    outerDeck.receiveShadow = !isSoftwareGl;
    stageGroup.add(outerDeck);

    const trimRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.82, 0.035, 16, 72)), primaryMetalMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.0;
    stageGroup.add(trimRing);

    const innerStage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.25, 0.12, 64)), obsidianMat);
    innerStage.position.y = 0.06;
    innerStage.receiveShadow = !isSoftwareGl;
    stageGroup.add(innerStage);
    scene.add(stageGroup);

    // Composite Trophy Group (center-left)
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(-0.35, 0.12, 0);

    const baseTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.88, 0.34, 8)), obsidianMat);
    baseTier.position.y = 0.17;
    baseTier.castShadow = !isSoftwareGl;
    trophyGroup.add(baseTier);

    const plaqueMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.22, 0.04)), plaqueMat);
    plaqueMesh.position.set(0, 0.17, 0.78);
    trophyGroup.add(plaqueMesh);

    const baseCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.68, 0.16, 32)), secondaryMetalMat);
    baseCollar.position.y = 0.42;
    baseCollar.castShadow = !isSoftwareGl;
    trophyGroup.add(baseCollar);

    const stemPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.28, 0.14),
      new THREE.Vector2(0.15, 0.36),
      new THREE.Vector2(0.24, 0.56),
      new THREE.Vector2(0.14, 0.76),
      new THREE.Vector2(0.32, 0.92),
      new THREE.Vector2(0.0, 0.92),
    ];
    const stemMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(stemPoints, 36)), secondaryMetalMat);
    stemMesh.position.y = 0.5;
    stemMesh.castShadow = !isSoftwareGl;
    trophyGroup.add(stemMesh);

    const cupPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.54, 0.26),
      new THREE.Vector2(0.68, 0.72),
      new THREE.Vector2(0.76, 1.08),
      new THREE.Vector2(0.84, 1.24),
      new THREE.Vector2(0.76, 1.26),
      new THREE.Vector2(0.64, 0.84),
      new THREE.Vector2(0.42, 0.3),
      new THREE.Vector2(0.0, 0.12),
    ];
    const cupMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(cupPoints, 48)), primaryMetalMat);
    cupMesh.position.y = 1.42;
    cupMesh.castShadow = !isSoftwareGl;
    trophyGroup.add(cupMesh);

    const cupLiner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.36, 0.48, 32)), velvetMat);
    cupLiner.position.y = 2.34;
    trophyGroup.add(cupLiner);

    // Swept Trophy Handles
    const makeHandle = (sign: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.66, 2.35, 0),
        new THREE.Vector3(sign * 1.06, 2.32, 0),
        new THREE.Vector3(sign * 1.12, 1.92, 0),
        new THREE.Vector3(sign * 0.84, 1.68, 0),
        new THREE.Vector3(sign * 0.48, 1.62, 0),
      ]);
      const mesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 28, 0.055, 14, false)), accentMetalMat);
      mesh.castShadow = !isSoftwareGl;
      return mesh;
    };
    const leftHandle = makeHandle(-1);
    const rightHandle = makeHandle(1);
    trophyGroup.add(leftHandle, rightHandle);

    const lipCrown = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.8, 0.04, 16, 48)), accentMetalMat);
    lipCrown.rotation.x = Math.PI / 2;
    lipCrown.position.y = 2.66;
    trophyGroup.add(lipCrown);

    // Cricket Ball Finial perched on gold crown pedestal
    const finialGroup = new THREE.Group();
    finialGroup.position.y = 2.74;
    const finialPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.17, 0.14, 24)), secondaryMetalMat);
    finialPost.position.y = 0.07;
    finialGroup.add(finialPost);

    const cricketBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 32, 24)), primaryMetalMat);
    cricketBall.position.y = 0.34;
    cricketBall.castShadow = !isSoftwareGl;
    finialGroup.add(cricketBall);

    const seamRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.222, 0.016, 10, 36)), accentMetalMat);
    seamRing.position.y = 0.34;
    seamRing.rotation.x = 0.55;
    seamRing.rotation.y = 0.35;
    finialGroup.add(seamRing);
    trophyGroup.add(finialGroup);

    scene.add(trophyGroup);

    // Composite Auctioneer Gavel & Sound Block (front-right)
    const gavelGroup = new THREE.Group();
    gavelGroup.position.set(1.22, 0.12, 0.58);

    const soundBlock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 36)), darkWalnutMat);
    soundBlock.position.y = 0.09;
    soundBlock.castShadow = !isSoftwareGl;
    soundBlock.receiveShadow = !isSoftwareGl;
    gavelGroup.add(soundBlock);

    const blockInlay = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.425, 0.018, 12, 36)), primaryMetalMat);
    blockInlay.rotation.x = Math.PI / 2;
    blockInlay.position.y = 0.175;
    gavelGroup.add(blockInlay);

    const malletAssembly = new THREE.Group();
    malletAssembly.position.set(-0.08, 0.33, 0);
    malletAssembly.rotation.z = -0.22;
    malletAssembly.rotation.y = 0.42;

    const malletHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 28)), darkWalnutMat);
    malletHead.rotation.z = Math.PI / 2;
    malletHead.castShadow = !isSoftwareGl;
    malletAssembly.add(malletHead);

    const leftCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.06, 28)), primaryMetalMat);
    leftCap.rotation.z = Math.PI / 2;
    leftCap.position.x = -0.25;
    malletAssembly.add(leftCap);

    const rightCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.06, 28)), primaryMetalMat);
    rightCap.rotation.z = Math.PI / 2;
    rightCap.position.x = 0.25;
    malletAssembly.add(rightCap);

    const handlePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.028, 0.35),
      new THREE.Vector2(0.044, 0.72),
      new THREE.Vector2(0.052, 0.92),
      new THREE.Vector2(0.0, 0.95),
    ];
    const gavelHandle = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(handlePoints, 20)), darkWalnutMat);
    gavelHandle.rotation.x = Math.PI / 2;
    gavelHandle.position.z = 0.06;
    gavelHandle.castShadow = !isSoftwareGl;
    malletAssembly.add(gavelHandle);

    gavelGroup.add(malletAssembly);
    scene.add(gavelGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.12, 1.35, 0.08);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    sceneHooksRef.current = {
      applyPreset: (p: CameraPreset) => {
        if (p === 'hero') {
          camera.position.set(4.1, 2.7, 5.1);
          controls.target.set(0.12, 1.35, 0.08);
        } else if (p === 'trophy') {
          camera.position.set(-0.35, 1.9, 3.3);
          controls.target.set(-0.35, 1.45, 0);
        } else if (p === 'gavel') {
          camera.position.set(2.8, 1.5, 2.4);
          controls.target.set(1.15, 0.4, 0.55);
        } else {
          camera.position.set(0.15, 6.2, 0.9);
          controls.target.set(0.15, 0.5, 0.15);
        }
        controls.update();
      },
      applyFinish: (f: TrophyFinish) => {
        const pal = FINISH_PALETTES[f];
        primaryMetalMat.color.setHex(pal.primary);
        secondaryMetalMat.color.setHex(pal.secondary);
        accentMetalMat.color.setHex(pal.accent);
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const h = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const afterDraw = (): Promise<void> =>
      new Promise((resolve) => {
        const gl = renderer.getContext();
        gl.flush();
        requestAnimationFrame(() => resolve());
      });

    let alive = true;
    const baseStemY = 0.5;
    const baseCupY = 1.42;
    const baseFinialY = 2.74;
    const baseMalletY = 0.33;

    const tick = async () => {
      while (alive) {
        await afterDraw();
        if (!alive) break;

        if (turntableRef.current) {
          trophyGroup.rotation.y += 0.0045;
          gavelGroup.rotation.y += 0.0025;
        }

        const exp = explodeRef.current;
        stemMesh.position.y = baseStemY + exp * 0.25;
        cupMesh.position.y = baseCupY + exp * 0.6;
        cupLiner.position.y = 2.34 + exp * 0.6;
        leftHandle.position.set(-exp * 0.32, exp * 0.55, 0);
        rightHandle.position.set(exp * 0.32, exp * 0.55, 0);
        lipCrown.position.y = 2.66 + exp * 0.72;
        finialGroup.position.y = baseFinialY + exp * 1.0;
        malletAssembly.position.y = baseMalletY + exp * 0.48;

        controls.update();
        renderer.render(scene, camera);
      }
    };

    void tick();

    return () => {
      alive = false;
      sceneHooksRef.current = null;
      resizeObserver.disconnect();
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tournamentName, currencySymbol, leadingTeamName, currentBid, currentPlayerName]);

  const canvasViewport = (
    <div
      className={`relative w-full bg-[#0B0F17] overflow-hidden ${
        embedded ? 'h-[520px] rounded-xl border border-white/10' : 'h-[82vh] max-h-[780px]'
      }`}
    >
      {/* WebGL Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Crisp Title Readout (Top-Left, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 bg-[#090C12]/90 border border-white/15 rounded-xl px-4 py-2.5 space-y-0.5">
        <p className="text-xs font-medium text-amber-400">3D Championship Trophy &amp; Gavel</p>
        <p className="text-sm font-display font-bold text-white">{tournamentName}</p>
        {leadingTeamName && currentBid > 0 ? (
          <p className="text-xs font-mono text-emerald-400">
            Lead: {leadingTeamName} · {formatCurrency(currentBid, currencySymbol)}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400">Drag to orbit · Scroll to zoom</p>
        )}
      </div>

      {/* Modal Close Button (if presented as overlay) */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 3D showcase"
          className="absolute top-4 right-4 p-2 rounded-lg bg-[#090C12]/95 border border-white/15 text-slate-200 hover:text-white hover:border-white/30"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Single Collapsible Bottom Control Dock (zero viewport occlusion, no backdrop-filter) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="px-3.5 py-1.5 rounded-lg bg-[#090C12]/95 border border-white/15 hover:border-amber-400/60 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
        >
          {controlsOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {controlsOpen && (
          <div className="w-full bg-[#090C12]/95 border border-white/15 rounded-xl px-4 py-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs">
            {/* Camera Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium mr-1">Camera:</span>
              {(['hero', 'trophy', 'gavel', 'top'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                    preset === p
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Finish Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium mr-1">Finish:</span>
              {(['gold', 'platinum', 'emerald'] as TrophyFinish[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFinish(f)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                    finish === f
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Explode View Slider */}
            <label className="flex items-center gap-2 text-slate-300">
              <span className="text-slate-400 font-medium">Inspect Parts:</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(Number(e.target.value))}
                className="w-24 accent-amber-500"
              />
            </label>

            {/* Turntable Toggle */}
            <button
              type="button"
              onClick={() => setTurntable((t) => !t)}
              className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 ${
                turntable
                  ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{turntable ? 'Turntable On' : 'Turntable Off'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return canvasViewport;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Championship Trophy Showcase"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden border border-white/15 bg-[#0B0F17]">
        {canvasViewport}
      </div>
    </div>
  );
}
```

## FILE: `src/components/AudioTranscribePanel.tsx` (386 lines)

```tsx
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileAudio, Loader2, Mic, Square, Trash2, Upload } from 'lucide-react';
import type { AuthSession } from '../types/auction';

const SESSION_STORAGE_KEY = 'zbsm_auction_session_v1';

interface AudioTranscribePanelProps {
  tournamentName: string;
  currentPlayerName?: string | null;
}

function getSessionToken(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.token || null;
  } catch {
    return null;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read audio bytes.'));
    reader.readAsDataURL(blob);
  });
}

export function AudioTranscribePanel({
  tournamentName,
  currentPlayerName,
}: AudioTranscribePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioLabel, setAudioLabel] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [contextHint, setContextHint] = useState(
    currentPlayerName
      ? `${tournamentName}, Lot: ${currentPlayerName}`
      : tournamentName,
  );
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  const setLoadedAudio = (blob: Blob, mime: string, label: string) => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    const url = URL.createObjectURL(blob);
    setAudioPreviewUrl(url);
    setAudioBlob(blob);
    setAudioMimeType(mime);
    setAudioLabel(label);
    setErrorMsg(null);
  };

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setTranscript('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone capture is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const cleanMime = (recorder.mimeType || 'audio/webm').split(';')[0];
        const recordedBlob = new Blob(chunksRef.current, { type: cleanMime });
        setLoadedAudio(
          recordedBlob,
          cleanMime,
          `Live Microphone Clip (${recordSeconds}s)`,
        );
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Microphone permission denied or unavailable: ${err.message}`
          : 'Could not access microphone.',
      );
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      setErrorMsg('Audio file must be under 18 MB.');
      e.target.value = '';
      return;
    }
    const mime = file.type || 'audio/mp3';
    setLoadedAudio(file, mime, file.name);
    setTranscript('');
    e.target.value = '';
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    const token = getSessionToken();
    if (!token) {
      setErrorMsg('Active Host Admin or Manager session required to transcribe.');
      return;
    }
    setIsTranscribing(true);
    setErrorMsg(null);
    try {
      const base64 = await blobToBase64(audioBlob);
      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: audioMimeType,
          contextPrompt: contextHint,
        }),
      });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Transcription failed (${res.status}).`);
      }
      setTranscript(data.transcript || '(No spoken words detected in clip.)');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to transcribe audio.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard?.writeText(transcript).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleClear = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setAudioBlob(null);
    setAudioLabel(null);
    setTranscript('');
    setErrorMsg(null);
  };

  return (
    <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h3 className="text-base font-display font-bold text-white">
            Live Audio &amp; Commentary Transcription
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Record live microphone auction announcements or upload pre-recorded MP3/WAV/WebM clips
            to generate accurate transcripts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void handleStartRecording()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Record Microphone</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Recording ({recordSeconds}s)</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.webm,.ogg,.m4a"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isRecording}
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 disabled:opacity-40 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload Audio File</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Optional Context Hint (Player Names / Terms)
            </label>
            <input
              type="text"
              value={contextHint}
              onChange={(e) => setContextHint(e.target.value)}
              placeholder="e.g. ZBSM Auction, Batch '18, Tanvir Rahman"
              className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 space-y-3">
            {isRecording ? (
              <div className="py-6 text-center space-y-2">
                <Mic className="w-7 h-7 text-red-400 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Recording Audio... <span className="font-mono text-amber-400">{recordSeconds}s</span>
                </p>
                <p className="text-xs text-slate-400">
                  Speak clearly, then click Stop Recording to review &amp; transcribe.
                </p>
              </div>
            ) : audioPreviewUrl ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white flex items-center gap-1.5 truncate">
                    <FileAudio className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="truncate">{audioLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear audio clip"
                    className="p-1.5 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <audio controls src={audioPreviewUrl} className="w-full h-10" />
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => void handleTranscribe()}
                  className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transcribing Audio...</span>
                    </>
                  ) : (
                    <span>Generate Accurate Transcript</span>
                  )}
                </button>
              </div>
            ) : (
              <div className="py-8 text-center space-y-1.5">
                <FileAudio className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-xs font-medium text-slate-300">No Audio Clip Loaded</p>
                <p className="text-[11px] text-slate-500">
                  Use Record Microphone or Upload Audio File above.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#090C12] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">Generated Transcript</span>
            {transcript && (
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1 rounded-md border border-white/15 hover:border-white/30 text-xs text-slate-200 flex items-center gap-1"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>

          <textarea
            rows={8}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your transcript will appear here once generated..."
            className="w-full flex-1 p-3 rounded-lg bg-[#111622] border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>
    </section>
  );
}
```

## FILE: `src/components/ConfettiBurst.tsx` (113 lines)

```tsx
import { useEffect, useRef } from 'react';

interface ConfettiBurstProps {
  active: boolean;
  accentColor?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

export function ConfettiBurst({ active, accentColor = '#EAB308' }: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = [accentColor, '#FBBF24', '#34D399', '#F8FAFC', '#F59E0B'];
    const cx = rect.width / 2;
    const cy = rect.height * 0.42;

    const particles: Particle[] = Array.from({ length: 110 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 110 + (Math.random() - 0.5) * 0.35;
      const speed = 4 + Math.random() * 10;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        alpha: 1,
      };
    });

    let rafId = 0;
    let frame = 0;

    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, rect.width, rect.height);
      let alive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24; // gravity
        p.vx *= 0.99;
        p.rotation += p.vr;
        if (frame > 70) {
          p.alpha = Math.max(0, p.alpha - 0.018);
        }
        if (p.alpha > 0.01 && p.y < rect.height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive && frame < 200) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, rect.width, rect.height);
    };
  }, [active, accentColor]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
    />
  );
}
```

## FILE: `src/components/ErrorBoundary.tsx` (69 lines)

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && parsed.error) {
      return `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'read'} on ${parsed.path})` : ''}`;
    }
  } catch {
    // Not structured JSON; return raw message
  }
  return raw || 'An unexpected error occurred.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatReadableError(error.message),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#111622] border border-red-500/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-display font-bold text-white">Something went wrong</h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
              }}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
```

## FILE: `src/components/GoogleDriveImportPanel.tsx` (1341 lines)

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Calendar,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { formatCurrency, type AuctionSnapshot } from '../types/auction';
import {
  computeSnapshotBackupFingerprint,
  deleteSavedAuctionArchive,
  firebaseAuth,
  listSavedAuctionArchives,
  loadSavedAuctionArchivePayload,
  saveAuctionArchiveToFirestore,
  subscribeToFirebaseAuth,
  type SavedAuctionArchiveSummary,
} from '../utils/firebaseClient';
import {
  clearWorkspaceAccessToken,
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from '../utils/googleWorkspaceAuth';
import {
  fetchDriveRawFileText,
  fetchSpreadsheetTabAsCsv,
  fetchSpreadsheetTabs,
  isGoogleSpreadsheetMime,
  listDriveImportFiles,
  WorkspaceAuthExpiredError,
  type DriveFileItem,
  type SpreadsheetTabInfo,
} from '../utils/googleDriveClient';
import {
  CHAT_APP_CONSOLE_URL,
  createAuctionCalendarEvent,
  createAuctionMeetSpace,
  importClassroomRosterAsPlayers,
  listChatSpaces,
  listClassroomCourses,
  openGoogleDrivePicker,
  postAuctionChatMessage,
  type ChatSpaceItem,
  type ClassroomCourse,
  type CreatedCalendarEvent,
  type CreatedMeetSpace,
} from '../utils/googleWorkspaceServices';
import { parseRegistrationPayload, SAMPLE_CSV_TEMPLATE, type ImportedPlayerDraft } from '../utils/playerImporter';
import { parseTeamRegistrationPayload, SAMPLE_TEAM_CSV_TEMPLATE, type ImportedTeamDraft } from '../utils/teamImporter';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';

interface GoogleDriveImportPanelProps {
  snapshot: AuctionSnapshot;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

type ImportStep = 'players' | 'teams';

export function GoogleDriveImportPanel({ snapshot, onAction }: GoogleDriveImportPanelProps) {
  const currency = snapshot.settings.currencySymbol;

  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getWorkspaceAccessToken());
  const [authBusy, setAuthBusy] = useState(false);

  // 2-step workflow: Step 1 Players -> Step 2 Teams
  const [step, setStep] = useState<ImportStep>('players');
  const [playersImportedDone, setPlayersImportedDone] = useState(false);
  const [teamsImportedDone, setTeamsImportedDone] = useState(false);

  // Drive + Sheets browser state
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);
  const [sheetTabs, setSheetTabs] = useState<SpreadsheetTabInfo[]>([]);
  const [selectedTabTitle, setSelectedTabTitle] = useState<string>('');
  const [loadingFileData, setLoadingFileData] = useState(false);

  // Classroom state
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [classroomBasePrice, setClassroomBasePrice] = useState('1500');
  const [loadingClassroom, setLoadingClassroom] = useState(false);

  // Parsed preview drafts
  const [playerDrafts, setPlayerDrafts] = useState<ImportedPlayerDraft[] | null>(null);
  const [teamDrafts, setTeamDrafts] = useState<ImportedTeamDraft[] | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [submittingImport, setSubmittingImport] = useState(false);

  // Feedback / Errors
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  // Firestore Cloud Archive state
  const [archives, setArchives] = useState<SavedAuctionArchiveSummary[]>([]);
  const [loadingArchives, setLoadingArchives] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [loadingArchiveId, setLoadingArchiveId] = useState<string | null>(null);
  const [confirmRestoreArchiveId, setConfirmRestoreArchiveId] = useState<string | null>(null);

  // Workspace Meet / Calendar / Chat coordination state
  const [meetSpace, setMeetSpace] = useState<CreatedMeetSpace | null>(null);
  const [busyMeet, setBusyMeet] = useState(false);

  const [calTitle, setCalTitle] = useState(`${snapshot.settings.tournamentName} — Live Session`);
  const [calDateTime, setCalDateTime] = useState(() => {
    const dt = new Date(Date.now() + 3600 * 1000);
    dt.setMinutes(0, 0, 0);
    const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    return localIso;
  });
  const [calResult, setCalResult] = useState<CreatedCalendarEvent | null>(null);
  const [busyCal, setBusyCal] = useState(false);

  const [chatSpaces, setChatSpaces] = useState<ChatSpaceItem[]>([]);
  const [selectedSpace, setSelectedSpace] = useState('');
  const [chatMessage, setChatMessage] = useState(
    `🏏 ${snapshot.settings.tournamentName} is open! Sold: ${snapshot.players.filter((p) => p.status === 'sold').length}, Live Pool: ${snapshot.players.filter((p) => p.status === 'available').length}.`,
  );
  const [chatNeedsSetup, setChatNeedsSetup] = useState(false);
  const [busyChat, setBusyChat] = useState(false);

  const refreshArchives = useCallback(async (signedUser: User | null) => {
    if (!signedUser) {
      setArchives([]);
      return;
    }
    setLoadingArchives(true);
    try {
      const list = await listSavedAuctionArchives();
      setArchives(list);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to list Firestore archives.');
    } finally {
      setLoadingArchives(false);
    }
  }, []);

  const lastAutoSavedFingerprintRef = useRef<string>('');
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeToFirebaseAuth((u) => {
      setUser(u);
      setAccessToken(getWorkspaceAccessToken());
      void refreshArchives(u);
    });
    return unsub;
  }, [refreshArchives]);

  // Quota-safe auto-backup to a single Firestore doc (`live_backup`) when Google is connected.
  // Seeds initial fingerprint on sign-in so opening the panel after a server restart never overwrites
  // an existing cloud backup; triggers only after teams, players, or settings actually change.
  useEffect(() => {
    if (!user || !user.emailVerified) {
      lastAutoSavedFingerprintRef.current = '';
      return;
    }
    if (snapshot.teams.length === 0 || snapshot.players.length === 0) return;

    const fingerprint = computeSnapshotBackupFingerprint(snapshot);
    if (!lastAutoSavedFingerprintRef.current) {
      lastAutoSavedFingerprintRef.current = fingerprint;
      return;
    }
    if (fingerprint === lastAutoSavedFingerprintRef.current) return;

    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      void saveAuctionArchiveToFirestore(snapshot, {
        archiveId: 'live_backup',
        tournamentNameOverride: `${snapshot.settings.tournamentName || 'ZBSM Auction'} (Auto-Backup)`,
      })
        .then(() => {
          lastAutoSavedFingerprintRef.current = fingerprint;
          void refreshArchives(firebaseAuth.currentUser);
        })
        .catch(() => {
          // Non-blocking background sync; manual Save Snapshot surfaces full error if needed
        });
    }, 3000);

    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [user, snapshot, refreshArchives]);

  const handleWorkspaceAuthError = (err: unknown) => {
    setStatusSuccess(null);
    if (err instanceof WorkspaceAuthExpiredError) {
      clearWorkspaceAccessToken();
      setAccessToken(null);
      setStatusError(err.message);
      return;
    }
    setStatusError(err instanceof Error ? err.message : 'Google Workspace request failed.');
  };

  const handleDownloadSampleCsv = (target: ImportStep) => {
    const content = target === 'players' ? SAMPLE_CSV_TEMPLATE : SAMPLE_TEAM_CSV_TEMPLATE;
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = target === 'players' ? 'zbsm_players_template.csv' : 'zbsm_teams_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setUser(res.user);
      setAccessToken(res.accessToken);
      await refreshArchives(res.user);
      setStatusSuccess(`Connected Google account (${res.user.email || 'Authorized'}).`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleWorkspace();
    setUser(null);
    setAccessToken(null);
    setDriveFiles([]);
    setSelectedFile(null);
    setCourses([]);
    setChatSpaces([]);
    setArchives([]);
    setStatusSuccess('Signed out of Google Workspace & Firebase.');
  };

  const ensureToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    await handleGoogleSignIn();
    return getWorkspaceAccessToken();
  };

  const handleLoadDriveFiles = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    setLoadingDrive(true);
    try {
      const files = await listDriveImportFiles(token, driveQuery);
      setDriveFiles(files);
      if (files.length === 0) {
        setStatusSuccess('No Google Sheets, CSV, or JSON files matched your search.');
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingDrive(false);
    }
  };

  const parseRawTextForCurrentStep = (rawText: string, fileName: string, targetStep: ImportStep) => {
    setWarnings([]);
    setStatusError(null);
    if (targetStep === 'players') {
      const parsed = parseRegistrationPayload(rawText, fileName);
      setPlayerDrafts(parsed.players);
      setTeamDrafts(null);
      setWarnings(parsed.warnings);
      setStatusSuccess(`Parsed ${parsed.players.length} player(s) from "${fileName}".`);
    } else {
      const parsed = parseTeamRegistrationPayload(rawText, fileName);
      setTeamDrafts(parsed.teams);
      setPlayerDrafts(null);
      setWarnings(parsed.warnings);
      setStatusSuccess(`Parsed ${parsed.teams.length} team(s) from "${fileName}".`);
    }
  };

  const handleSelectDriveFile = async (file: DriveFileItem, overrideStep?: ImportStep) => {
    const activeStep = overrideStep ?? step;
    setSelectedFile(file);
    setSheetTabs([]);
    setSelectedTabTitle('');
    setPlayerDrafts(null);
    setTeamDrafts(null);
    setStatusError(null);
    setStatusSuccess(null);

    const token = await ensureToken();
    if (!token) return;
    setLoadingFileData(true);
    try {
      if (isGoogleSpreadsheetMime(file.mimeType)) {
        const meta = await fetchSpreadsheetTabs(token, file.id);
        setSheetTabs(meta.tabs);
        if (meta.tabs.length > 0) {
          const firstTab = meta.tabs[0].title;
          setSelectedTabTitle(firstTab);
          const csv = await fetchSpreadsheetTabAsCsv(token, file.id, firstTab);
          parseRawTextForCurrentStep(csv, `${file.name} - ${firstTab}.csv`, activeStep);
        } else {
          setStatusError('This Google Spreadsheet has no readable sheet tabs.');
        }
      } else {
        const text = await fetchDriveRawFileText(token, file);
        parseRawTextForCurrentStep(text, file.name, activeStep);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingFileData(false);
    }
  };

  const handleSwitchSheetTab = async (tabTitle: string) => {
    if (!selectedFile) return;
    setSelectedTabTitle(tabTitle);
    const token = await ensureToken();
    if (!token) return;
    setLoadingFileData(true);
    try {
      const csv = await fetchSpreadsheetTabAsCsv(token, selectedFile.id, tabTitle);
      parseRawTextForCurrentStep(csv, `${selectedFile.name} - ${tabTitle}.csv`, step);
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingFileData(false);
    }
  };

  const handleOpenPicker = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    try {
      const picked = await openGoogleDrivePicker(token);
      if (picked) {
        await handleSelectDriveFile(picked);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    }
  };

  const handleFetchClassroomCourses = async () => {
    setStatusError(null);
    const token = await ensureToken();
    if (!token) return;
    setLoadingClassroom(true);
    try {
      const list = await listClassroomCourses(token);
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId(list[0].id);
      } else {
        setStatusSuccess('No active Google Classroom courses found for this account.');
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingClassroom(false);
    }
  };

  const handleImportClassroomStudents = async () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;
    const token = await ensureToken();
    if (!token) return;
    setLoadingClassroom(true);
    setStatusError(null);
    try {
      const baseNum = Math.max(0, Math.round(Number(classroomBasePrice) || 1500));
      const drafts = await importClassroomRosterAsPlayers(token, course, baseNum);
      if (drafts.length === 0) {
        setStatusError(`No student records found in Classroom course "${course.name}".`);
      } else {
        setStep('players');
        setPlayerDrafts(drafts);
        setTeamDrafts(null);
        setWarnings([]);
        setStatusSuccess(`Loaded ${drafts.length} student player(s) from "${course.name}".`);
      }
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setLoadingClassroom(false);
    }
  };

  const handleConfirmStepImport = async () => {
    setSubmittingImport(true);
    setStatusError(null);
    try {
      if (step === 'players' && playerDrafts && playerDrafts.length > 0) {
        const ok = await onAction('players:import', {
          players: playerDrafts,
          mode: importMode,
        });
        if (ok) {
          setPlayersImportedDone(true);
          setStatusSuccess(
            `Imported ${playerDrafts.length} player(s) into the auction roster. Advancing to Step 2: Import Teams.`,
          );
          setPlayerDrafts(null);
          setSelectedFile(null);
          setSheetTabs([]);
          setImportMode('merge');
          setStep('teams');
        }
      } else if (step === 'teams' && teamDrafts && teamDrafts.length > 0) {
        const ok = await onAction('teams:import', {
          teams: teamDrafts,
          mode: importMode,
        });
        if (ok) {
          setTeamsImportedDone(true);
          setStatusSuccess(`Imported ${teamDrafts.length} team franchise(s) into the auction.`);
          setTeamDrafts(null);
          setSelectedFile(null);
          setSheetTabs([]);
        }
      }
    } finally {
      setSubmittingImport(false);
    }
  };

  const handleSaveToFirestore = async () => {
    setSavingCloud(true);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      if (!firebaseAuth.currentUser) {
        await handleGoogleSignIn();
      }
      const saved = await saveAuctionArchiveToFirestore(snapshot);
      await refreshArchives(firebaseAuth.currentUser);
      setStatusSuccess(
        `Saved "${saved.tournamentName}" (${saved.totalTeams} teams, ${saved.totalPlayers} players) to Firebase Cloud Firestore.`,
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to save archive to Firestore.');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleLoadArchive = async (archive: SavedAuctionArchiveSummary) => {
    setLoadingArchiveId(archive.id);
    setConfirmRestoreArchiveId(null);
    setStatusError(null);
    setStatusSuccess(null);
    try {
      const { players, teams } = await loadSavedAuctionArchivePayload(archive.id);
      if (teams.length < 2 || players.length === 0) {
        setStatusError('This archive does not contain enough teams or players to restore.');
        return;
      }
      const ok = await onAction('auction:restore_archive', { teams, players });
      if (ok) {
        const soldCount = players.filter((p) => p.status === 'sold').length;
        setStatusSuccess(
          `Restored "${archive.tournamentName}" (${teams.length} teams, ${players.length} players, ${soldCount} sold) from Cloud Firestore.`,
        );
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to restore archive.');
    } finally {
      setLoadingArchiveId(null);
    }
  };

  const handleCreateMeet = async () => {
    setBusyMeet(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      const space = await createAuctionMeetSpace(token);
      setMeetSpace(space);
      setStatusSuccess('Google Meet live room created.');
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setBusyMeet(false);
    }
  };

  const handleCreateCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyCal(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      const start = new Date(calDateTime);
      const end = new Date(start.getTime() + 2 * 3600 * 1000);
      const created = await createAuctionCalendarEvent(token, {
        summary: calTitle.trim() || snapshot.settings.tournamentName,
        description: `ZBSM Live Player Auction · ${snapshot.teams.length} Teams · ${snapshot.players.length} Players${meetSpace ? `\nMeet Link: ${meetSpace.meetingUri}` : ''}`,
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        location: meetSpace?.meetingUri || undefined,
      });
      setCalResult(created);
      setStatusSuccess(`Scheduled "${created.summary}" on Google Calendar.`);
    } catch (err) {
      handleWorkspaceAuthError(err);
    } finally {
      setBusyCal(false);
    }
  };

  const handleLoadChatSpaces = async () => {
    setBusyChat(true);
    setStatusError(null);
    setChatNeedsSetup(false);
    try {
      const token = await ensureToken();
      if (!token) return;
      const spaces = await listChatSpaces(token);
      setChatSpaces(spaces);
      if (spaces.length > 0) {
        setSelectedSpace(spaces[0].name);
      } else {
        setStatusSuccess('No Google Chat spaces available for your account.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Google Chat app not found')) {
        setChatNeedsSetup(true);
      }
      handleWorkspaceAuthError(err);
    } finally {
      setBusyChat(false);
    }
  };

  const handleSendChatAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpace || !chatMessage.trim()) return;
    setBusyChat(true);
    setStatusError(null);
    try {
      const token = await ensureToken();
      if (!token) return;
      await postAuctionChatMessage(token, selectedSpace, chatMessage.trim());
      setStatusSuccess('Posted auction update to Google Chat space.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Google Chat app not found')) {
        setChatNeedsSetup(true);
      }
      handleWorkspaceAuthError(err);
    } finally {
      setBusyChat(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Auth & Cloud Connection Header */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-display font-bold text-white">
              Google Drive, Workspace &amp; Cloud Firestore Sync
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Import Player rosters first, then Team lists directly from Google Drive, Sheets, Picker,
            or Classroom, and back up snapshots to Firebase Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user ? (
            <>
              <div className="text-right">
                <p className="text-xs font-semibold text-emerald-400">
                  {accessToken ? 'Google Connected' : 'Firebase Connected (Drive Re-auth Optional)'}
                </p>
                <p className="text-xs text-slate-300 font-mono">{user.email}</p>
              </div>
              {!accessToken && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
                >
                  Authorize Drive &amp; Workspace
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                className="px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs text-slate-300 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              {authBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </section>

      {statusError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-4"
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="text-red-300 underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {statusSuccess && (
        <div className="px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusSuccess}</span>
        </div>
      )}

      {chatNeedsSetup && (
        <div className="px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
          <p className="font-semibold">Google Chat App Setup Required</p>
          <p>
            Google Chat requires a Business or Enterprise Workspace account and a configured Chat
            App in Google Cloud Console before messages can be posted.
          </p>
          <a
            href={CHAT_APP_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-amber-300 underline font-medium"
          >
            Open Google Chat Configuration in Cloud Console
          </a>
        </div>
      )}

      {/* 2-Step Guided Google Drive Importer (Players -> Teams) */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStep('players');
                setTeamDrafts(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                step === 'players'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#090C12] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <span>1. প্লেয়ার তথ্য (Players)</span>
              {playersImportedDone && <Check className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('teams');
                setPlayerDrafts(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                step === 'teams'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#090C12] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <span>2. টিম তথ্য (Teams)</span>
              {teamsImportedDone && <Check className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleOpenPicker()}
              className="px-3.5 py-2 rounded-lg bg-[#090C12] border border-amber-400/40 hover:border-amber-400 text-xs font-semibold text-amber-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Google Picker</span>
            </button>
            <button
              type="button"
              disabled={loadingDrive}
              onClick={() => void handleLoadDriveFiles()}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              {loadingDrive ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>Browse My Drive</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Drive Search + File List + Classroom */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={
                    step === 'players'
                      ? 'Search Drive files for players...'
                      : 'Search Drive files for teams...'
                  }
                  value={driveQuery}
                  onChange={(e) => setDriveQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleLoadDriveFiles();
                  }}
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleLoadDriveFiles()}
                className="h-9 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold"
              >
                Find
              </button>
            </div>

            {driveFiles.length > 0 ? (
              <div className="max-h-60 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                {driveFiles.map((file) => {
                  const isSheet = isGoogleSpreadsheetMime(file.mimeType);
                  const isSelected = selectedFile?.id === file.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => void handleSelectDriveFile(file)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-white/[0.04] transition-colors ${
                        isSelected ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileSpreadsheet
                          className={`w-4 h-4 shrink-0 ${
                            isSheet ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{file.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {isSheet ? 'Google Sheet' : 'CSV / JSON'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-amber-400 font-semibold shrink-0">
                        Load
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#090C12] border border-white/10 text-xs text-slate-400 text-center">
                Click <strong className="text-slate-200">Browse My Drive</strong> or{' '}
                <strong className="text-amber-300">Google Picker</strong> to select your{' '}
                {step === 'players' ? 'Players Sheet/CSV/JSON' : 'Teams Sheet/CSV/JSON'}.
              </div>
            )}

            {/* Google Sheet Tab Picker */}
            {sheetTabs.length > 0 && selectedFile && (
              <div className="p-3 rounded-lg bg-[#090C12] border border-emerald-500/30 space-y-2">
                <label className="block text-xs font-semibold text-emerald-300">
                  Sheet Tab in "{selectedFile.name}"
                </label>
                <select
                  value={selectedTabTitle}
                  onChange={(e) => void handleSwitchSheetTab(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                >
                  {sheetTabs.map((t) => (
                    <option key={t.sheetId} value={t.title}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Google Classroom Quick Import for Step 1 Players */}
            {step === 'players' && (
              <div className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-white">
                      Google Classroom Roster Import
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={loadingClassroom}
                    onClick={() => void handleFetchClassroomCourses()}
                    className="text-xs text-amber-400 hover:text-amber-300 underline"
                  >
                    {loadingClassroom ? 'Loading...' : 'Load Courses'}
                  </button>
                </div>

                {courses.length > 0 && (
                  <div className="space-y-2">
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.section ? ` (${c.section})` : ''}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={classroomBasePrice}
                        onChange={(e) => setClassroomBasePrice(e.target.value)}
                        placeholder="Default Base Price"
                        className="w-32 h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        disabled={loadingClassroom}
                        onClick={() => void handleImportClassroomStudents()}
                        className="flex-1 h-9 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
                      >
                        Import Students as Players
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Preview & Confirm Import */}
          <div className="lg:col-span-7 bg-[#090C12] border border-white/10 rounded-xl p-4 flex flex-col justify-between">
            {loadingFileData ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                <span>Reading file from Google Drive...</span>
              </div>
            ) : step === 'players' && playerDrafts ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Step 1 Preview ·{' '}
                    <span className="font-mono text-amber-400">{playerDrafts.length}</span> Players
                  </p>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                    {(['merge', 'replace'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setImportMode(m)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                          importMode === m
                            ? m === 'replace'
                              ? 'bg-red-500 text-white'
                              : 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'merge' ? 'Merge New' : 'Replace All'}
                      </button>
                    ))}
                  </div>
                </div>

                {warnings.length > 0 && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                    {warnings.slice(0, 3).join(' ')}
                  </p>
                )}

                <div className="max-h-64 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg">
                  {playerDrafts.map((p, i) => (
                    <div key={`${p.name}-${i}`} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {p.batch} · {p.category}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-amber-400 shrink-0">
                        {formatCurrency(p.basePrice, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={submittingImport}
                    onClick={() => void handleConfirmStepImport()}
                    className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>
                      {submittingImport
                        ? 'Importing...'
                        : `Import ${playerDrafts.length} Players & Continue →`}
                    </span>
                  </button>
                </div>
              </div>
            ) : step === 'teams' && teamDrafts ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Step 2 Preview ·{' '}
                    <span className="font-mono text-amber-400">{teamDrafts.length}</span> Teams
                  </p>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                    {(['merge', 'replace'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setImportMode(m)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                          importMode === m
                            ? m === 'replace'
                              ? 'bg-red-500 text-white'
                              : 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'merge' ? 'Merge New' : 'Replace Teams'}
                      </button>
                    ))}
                  </div>
                </div>

                {warnings.length > 0 && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                    {warnings.slice(0, 3).join(' ')}
                  </p>
                )}

                <div className="max-h-64 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg">
                  {teamDrafts.map((t, i) => (
                    <div key={`${t.name}-${i}`} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamBadge team={t} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {t.name} ({t.shortCode})
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            Max {t.maxSquadSize} · PIN: {t.managerPin || 'Auto'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 shrink-0">
                        {formatCurrency(t.purseTotal, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={submittingImport}
                    onClick={() => void handleConfirmStepImport()}
                    className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs"
                  >
                    {submittingImport
                      ? 'Saving Teams...'
                      : `Confirm Team Import (${teamDrafts.length})`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-14 text-center space-y-3">
                <FileSpreadsheet className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">
                  {step === 'players'
                    ? 'Step 1: Select a Player Sheet / CSV / JSON from Drive'
                    : 'Step 2: Select a Team Sheet / CSV / JSON from Drive'}
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {step === 'players'
                    ? 'Required columns: name, batch, category, basePrice (optional: photo, jerseyNumber).'
                    : 'Required columns: name (or teamName), shortCode, purseTotal, maxSquadSize.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleDownloadSampleCsv(step)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 text-xs text-slate-200 hover:text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Download Sample {step === 'players' ? 'Players' : 'Teams'} CSV Template
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cloud Firestore Snapshots & Workspace Coordination */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Firebase Firestore Archives */}
        <section className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-display font-bold text-white">
                Firebase Cloud Archives
              </h4>
              <p className="text-xs text-slate-400">
                Save or restore complete auction rosters, teams, and sold results across devices.
              </p>
            </div>
            <button
              type="button"
              disabled={savingCloud}
              onClick={() => void handleSaveToFirestore()}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              {savingCloud ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              <span>Save Snapshot</span>
            </button>
          </div>

          {!user ? (
            <p className="text-xs text-slate-400 py-6 text-center bg-[#090C12] rounded-lg border border-white/10">
              Sign in with Google above to view and save cloud auction archives.
            </p>
          ) : loadingArchives ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>Loading cloud archives...</span>
            </div>
          ) : archives.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center bg-[#090C12] rounded-lg border border-white/10">
              No saved cloud snapshots yet. Click Save Snapshot to store the current state.
            </p>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
              {archives.map((arc) => {
                const isConfirming = confirmRestoreArchiveId === arc.id;
                return (
                  <div key={arc.id} className="p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {arc.tournamentName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {arc.totalTeams} teams · {arc.soldPlayers}/{arc.totalPlayers} sold ·{' '}
                          {arc.updatedAtLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={loadingArchiveId === arc.id}
                          onClick={() =>
                            isConfirming
                              ? void handleLoadArchive(arc)
                              : setConfirmRestoreArchiveId(arc.id)
                          }
                          className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1 transition-colors ${
                            isConfirming
                              ? 'bg-red-600 hover:bg-red-500 text-white font-semibold'
                              : 'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <CloudDownload
                            className={`w-3.5 h-3.5 ${isConfirming ? 'text-white' : 'text-amber-400'}`}
                          />
                          <span>
                            {loadingArchiveId === arc.id
                              ? 'Restoring...'
                              : isConfirming
                                ? 'Confirm Restore'
                                : 'Restore'}
                          </span>
                        </button>
                        {isConfirming ? (
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreArchiveId(null)}
                            className="px-2 py-1.5 rounded-md border border-white/15 text-xs text-slate-300 hover:text-white"
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete archive ${arc.tournamentName}`}
                            onClick={() =>
                              void deleteSavedAuctionArchive(arc.id).then(() =>
                                refreshArchives(user),
                              )
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {isConfirming && (
                      <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-md px-2.5 py-1.5">
                        This replaces the current live roster and teams with this cloud snapshot
                        ({arc.soldPlayers}/{arc.totalPlayers} sold results preserved).
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Google Meet, Calendar & Chat Coordination */}
        <section className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
          <div>
            <h4 className="text-sm font-display font-bold text-white">
              Broadcast Room Coordination (Meet, Calendar &amp; Chat)
            </h4>
            <p className="text-xs text-slate-400">
              Create a live manager huddle, add the auction session to Calendar, or post live updates.
            </p>
          </div>

          {/* Google Meet */}
          <div className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-emerald-400" />
                <span>Google Meet Auction Briefing Room</span>
              </p>
              {meetSpace ? (
                <a
                  href={meetSpace.meetingUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-amber-400 underline font-mono break-all"
                >
                  {meetSpace.meetingUri}
                </a>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Instant room link for team captains &amp; organizers
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={busyMeet}
              onClick={() => void handleCreateMeet()}
              className="px-3 py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold whitespace-nowrap"
            >
              {busyMeet ? 'Creating...' : meetSpace ? 'New Meet Link' : 'Create Meet Room'}
            </button>
          </div>

          {/* Google Calendar */}
          <form
            onSubmit={handleCreateCalendarEvent}
            className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-2.5"
          >
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Schedule Auction on Google Calendar</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={calTitle}
                onChange={(e) => setCalTitle(e.target.value)}
                className="h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              />
              <input
                type="datetime-local"
                required
                value={calDateTime}
                onChange={(e) => setCalDateTime(e.target.value)}
                className="h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              {calResult?.htmlLink ? (
                <a
                  href={calResult.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-emerald-400 underline"
                >
                  Open Scheduled Event →
                </a>
              ) : (
                <span className="text-[11px] text-slate-500">Creates a 2-hour primary calendar event</span>
              )}
              <button
                type="submit"
                disabled={busyCal}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                {busyCal ? 'Scheduling...' : 'Add to Calendar'}
              </button>
            </div>
          </form>

          {/* Google Chat */}
          <form
            onSubmit={handleSendChatAnnouncement}
            className="p-3.5 rounded-lg bg-[#090C12] border border-white/10 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>Post Live Update to Google Chat</span>
              </p>
              <button
                type="button"
                disabled={busyChat}
                onClick={() => void handleLoadChatSpaces()}
                className="text-xs text-amber-400 hover:text-amber-300 underline"
              >
                Load Spaces
              </button>
            </div>
            {chatSpaces.length > 0 && (
              <select
                value={selectedSpace}
                onChange={(e) => setSelectedSpace(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              >
                {chatSpaces.map((sp) => (
                  <option key={sp.name} value={sp.name}>
                    {sp.displayName || sp.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder="Write auction update..."
                className="flex-1 h-9 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyChat || !selectedSpace}
                className="px-3 h-9 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold whitespace-nowrap"
              >
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
```

## FILE: `src/components/HostAdminView.tsx` (2877 lines)

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Cloud,
  Copy,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  Gavel,
  IdCard,
  ImageDown,
  KeyRound,
  Lock,
  Palette,
  LogOut,
  Maximize2,
  Pause,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Trophy,
  Undo2,
  Unlock,
  Upload,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  computeMaxBidForTeam,
  formatCurrency,
  getTeamSquadCount,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { AudioTranscribePanel } from './AudioTranscribePanel';
import { GoogleDriveImportPanel } from './GoogleDriveImportPanel';
import { LeagueBrandingPanel } from './LeagueBrandingPanel';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerCardDownloadPanel } from './PlayerCardDownloadPanel';
import { PlayerImporterPanel } from './PlayerImporterPanel';
import { PostAuctionExportPanel } from './PostAuctionExportPanel';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';
import type { ImportedPlayerDraft } from '../utils/playerImporter';
import { saveStoredLeagueBranding } from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { exportAllRegisteredPlayersPdf } from '../utils/registrationPdfExporter';
import { playAuctionSound } from '../utils/soundEffects';

interface HostAdminViewProps {
  snapshot: AuctionSnapshot;
  connectionState: string;
  errorMessage: string | null;
  authToken?: string;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onLogout: () => void;
  onClearError: () => void;
  onOpenRegistrationPortal?: () => void;
}

type HostTab = 'stage' | 'roster' | 'cards' | 'teams' | 'branding' | 'drive' | 'studio' | 'export' | 'pins';

const TEAM_COLOR_PRESETS = ['#EAB308', '#3B82F6', '#10B981', '#F43F5E', '#8B5CF6', '#F97316', '#06B6D4'];

export function HostAdminView({
  snapshot,
  connectionState,
  errorMessage,
  authToken,
  onAction,
  onLogout,
  onClearError,
  onOpenRegistrationPortal,
}: HostAdminViewProps) {
  const [activeTab, setActiveTab] = useState<HostTab>('stage');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pool' | 'available' | 'sold' | 'unsold'>('all');

  // Player Registration state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerBatch, setNewPlayerBatch] = useState("Batch '20");
  const [newPlayerCategory, setNewPlayerCategory] = useState('All-Rounder');
  const [newPlayerBasePrice, setNewPlayerBasePrice] = useState('2000');
  const [newPlayerPhoto, setNewPlayerPhoto] = useState('');
  const [newPlayerAutoApprove, setNewPlayerAutoApprove] = useState(true);

  // Team Registration / Add Team Form state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamShort, setTeamShort] = useState('');
  const [teamColor, setTeamColor] = useState(TEAM_COLOR_PRESETS[0]);
  const [teamLogo, setTeamLogo] = useState('');
  const [teamPurse, setTeamPurse] = useState('50000');
  const [teamMaxSquad, setTeamMaxSquad] = useState('15');
  const [teamPin, setTeamPin] = useState('');
  const [savingTeam, setSavingTeam] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // PIN & Settings Form state
  const [hostPinDraft, setHostPinDraft] = useState(snapshot.pins?.hostPin ?? '2026');
  const [stagePinDraft, setStagePinDraft] = useState(snapshot.pins?.stagePin ?? '8888');
  const [viewerPinDraft, setViewerPinDraft] = useState(snapshot.pins?.viewerPin ?? '1111');
  const [tournamentDraft, setTournamentDraft] = useState(snapshot.settings.tournamentName);
  const [timerDraft, setTimerDraft] = useState(String(snapshot.settings.defaultTimerSeconds));
  const [currencyDraft, setCurrencyDraft] = useState(snapshot.settings.currencySymbol);
  const [incrementsDraft, setIncrementsDraft] = useState(snapshot.settings.bidIncrements.join(', '));
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hidePrivateInfo, setHidePrivateInfo] = useState(true);
  const [queueBatchFilter, setQueueBatchFilter] = useState('all');
  const [queueCategoryFilter, setQueueCategoryFilter] = useState('all');
  const [selectedIncrement, setSelectedIncrement] = useState<number>(
    snapshot.settings.bidIncrements[0] || 500,
  );
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinPreviewPlayer, setSpinPreviewPlayer] = useState<PlayerProfile | null>(null);
  const [bidResetDraft, setBidResetDraft] = useState(
    String(snapshot.settings.bidResetSeconds ?? 12),
  );
  const [editingStepsInline, setEditingStepsInline] = useState(false);
  const [inlineStepsText, setInlineStepsText] = useState(
    snapshot.settings.bidIncrements.join(', '),
  );
  const [previewTeamCardId, setPreviewTeamCardId] = useState<string | null>(null);
  const [copiedRegLink, setCopiedRegLink] = useState(false);
  const [exportingRosterPdf, setExportingRosterPdf] = useState(false);

  const registrationShareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?register=1` : '/?register=1';

  const handleCopyRegistrationLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationShareUrl);
      setCopiedRegLink(true);
      setSavedFeedback('Registration portal link copied to clipboard.');
      window.setTimeout(() => {
        setCopiedRegLink(false);
        setSavedFeedback(null);
      }, 2500);
    } catch {
      setSavedFeedback('Select and copy the registration URL shown in Roster & Import.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const handleExportAllPlayersPdf = async () => {
    if (exportingRosterPdf || snapshot.players.length === 0) return;
    setExportingRosterPdf(true);
    setUploadError(null);
    try {
      await exportAllRegisteredPlayersPdf(
        snapshot.players,
        snapshot.settings.tournamentName,
        snapshot.settings.currencySymbol,
      );
      setSavedFeedback('Exported All Registered Players A4 PDF sheet.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to export registered players PDF.',
      );
    } finally {
      setExportingRosterPdf(false);
    }
  };

  const { settings, teams, players, auction, presence, activityLog } = snapshot;
  const currency = settings.currencySymbol;

  const prevBidIdRef = useRef<string | undefined>(auction.bids[0]?.id);
  const prevStatusRef = useRef(auction.status);

  useEffect(() => {
    const topBidId = auction.bids[0]?.id;
    if (topBidId && topBidId !== prevBidIdRef.current) {
      playAuctionSound('bid', soundEnabled);
    }
    prevBidIdRef.current = topBidId;
  }, [auction.bids, soundEnabled]);

  useEffect(() => {
    if (auction.status !== prevStatusRef.current) {
      if (auction.status === 'sold_stamp') playAuctionSound('sold', soundEnabled);
      else if (auction.status === 'unsold_stamp') playAuctionSound('unsold', soundEnabled);
      prevStatusRef.current = auction.status;
    }
  }, [auction.status, soundEnabled]);

  useEffect(() => {
    if (auction.status === 'bidding' && auction.timerSeconds > 0 && auction.timerSeconds <= 5) {
      playAuctionSound('tick', soundEnabled);
    }
  }, [auction.status, auction.timerSeconds, soundEnabled]);

  useEffect(() => {
    setTournamentDraft(settings.tournamentName);
    setTimerDraft(String(settings.defaultTimerSeconds));
    setBidResetDraft(String(settings.bidResetSeconds ?? 12));
    setCurrencyDraft(settings.currencySymbol);
    const joined = settings.bidIncrements.join(', ');
    setIncrementsDraft(joined);
    setInlineStepsText(joined);
  }, [
    settings.tournamentName,
    settings.defaultTimerSeconds,
    settings.bidResetSeconds,
    settings.currencySymbol,
    settings.bidIncrements,
  ]);

  const activeIncrement = settings.bidIncrements.includes(selectedIncrement)
    ? selectedIncrement
    : settings.bidIncrements[0] || 500;

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const availableQueue = useMemo(
    () => players.filter((p) => p.status === 'available'),
    [players],
  );

  const availableBatches = useMemo(
    () => Array.from(new Set(availableQueue.map((p) => p.batch))).sort(),
    [availableQueue],
  );
  const availableCategories = useMemo(
    () => Array.from(new Set(availableQueue.map((p) => p.category))).sort(),
    [availableQueue],
  );

  const filteredQueue = useMemo(() => {
    return availableQueue.filter((p) => {
      if (queueBatchFilter !== 'all' && p.batch !== queueBatchFilter) return false;
      if (queueCategoryFilter !== 'all' && p.category !== queueCategoryFilter) return false;
      return true;
    });
  }, [availableQueue, queueBatchFilter, queueCategoryFilter]);

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.mobileNumber && p.mobileNumber.toLowerCase().includes(q)) ||
        (p.registrationCode && p.registrationCode.toLowerCase().includes(q)) ||
        (p.jerseyName && p.jerseyName.toLowerCase().includes(q)) ||
        (p.jerseyNumber && p.jerseyNumber.toLowerCase().includes(q))
      );
    });
  }, [players, searchQuery, statusFilter]);

  const nextMinBid = currentPlayer
    ? auction.highestBidderTeamId
      ? auction.currentBid + activeIncrement
      : currentPlayer.basePrice
    : 0;

  const handleFloorBid = async (team: Team, increment?: number) => {
    if (!currentPlayer) return;
    const amount =
      auction.highestBidderTeamId === null
        ? currentPlayer.basePrice
        : auction.currentBid + (increment ?? activeIncrement);
    await onAction('bid:place', { teamId: team.id, amount });
  };

  const handleRandomSpin = () => {
    if (isSpinning || filteredQueue.length === 0) return;
    setIsSpinning(true);
    let step = 0;
    const totalSteps = 10;
    const intervalId = window.setInterval(() => {
      const pick = filteredQueue[Math.floor(Math.random() * filteredQueue.length)];
      setSpinPreviewPlayer(pick);
      playAuctionSound('spin', soundEnabled);
      step += 1;
      if (step >= totalSteps) {
        window.clearInterval(intervalId);
        setIsSpinning(false);
        setSpinPreviewPlayer(null);
        void onAction('auction:spin_random', {
          batch: queueBatchFilter,
          category: queueCategoryFilter,
        });
      }
    }, 95);
  };

  const handleImportPlayers = async (
    imported: ImportedPlayerDraft[],
    mode: 'merge' | 'replace',
  ): Promise<boolean> => {
    return onAction('players:import', { players: imported, mode });
  };

  const handleAddSinglePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    setUploadError(null);
    const ok = await onAction('players:add', {
      name: newPlayerName.trim(),
      batch: newPlayerBatch.trim(),
      category: newPlayerCategory.trim(),
      basePrice: Number(newPlayerBasePrice) || 1000,
      photo: newPlayerPhoto.trim(),
      status: newPlayerAutoApprove ? 'available' : 'pool',
    });
    if (ok) {
      setNewPlayerName('');
      setNewPlayerPhoto('');
      setSavedFeedback(
        newPlayerAutoApprove
          ? 'Player added directly to live auction pool.'
          : 'Player registered with pending status—toggle approval to enter live pool.',
      );
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const loadTeamIntoForm = (team: Team) => {
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setTeamShort(team.shortCode);
    setTeamColor(team.color);
    setTeamLogo(team.logo || '');
    setTeamPurse(String(team.purseTotal));
    setTeamMaxSquad(String(team.maxSquadSize));
    setTeamPin(team.managerPin || '');
  };

  const resetTeamForm = () => {
    setEditingTeamId(null);
    setTeamName('');
    setTeamShort('');
    setTeamColor(TEAM_COLOR_PRESETS[teams.length % TEAM_COLOR_PRESETS.length]);
    setTeamLogo('');
    setTeamPurse('50000');
    setTeamMaxSquad('15');
    setTeamPin('');
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTeam) return;
    setUploadError(null);
    setSavingTeam(true);
    const savedTeamName = teamName.trim();
    const wasEditing = Boolean(editingTeamId);
    try {
      const ok = await onAction('teams:upsert', {
        id: editingTeamId || undefined,
        name: savedTeamName,
        shortCode: teamShort,
        color: teamColor,
        logo: teamLogo.trim(),
        purseTotal: Number(teamPurse) || 50000,
        maxSquadSize: Number(teamMaxSquad) || 15,
        managerPin: teamPin.trim(),
      });
      if (ok) {
        resetTeamForm();
        setSavedFeedback(
          wasEditing
            ? `Updated team "${savedTeamName}".`
            : `Registered team "${savedTeamName}".`,
        );
        window.setTimeout(() => setSavedFeedback(null), 3000);
      }
    } finally {
      setSavingTeam(false);
    }
  };

  const handlePlayerPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 320);
      setNewPlayerPhoto(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process photo.');
    }
    e.target.value = '';
  };

  const handleTeamLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 256);
      setTeamLogo(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process team logo.');
    }
    e.target.value = '';
  };

  const handleSavePins = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onAction('pins:update', {
      hostPin: hostPinDraft,
      stagePin: stagePinDraft,
      viewerPin: viewerPinDraft,
    });
    if (ok) {
      setSavedFeedback('Role PIN codes updated.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedIncrements = incrementsDraft
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const ok = await onAction('settings:update', {
      tournamentName: tournamentDraft,
      defaultTimerSeconds: Number(timerDraft) || 25,
      bidResetSeconds: Number(bidResetDraft) || 12,
      currencySymbol: currencyDraft,
      bidIncrements: parsedIncrements.length > 0 ? parsedIncrements : [500, 1000, 2000],
    });
    if (ok) {
      setSavedFeedback('Auction settings saved.');
      window.setTimeout(() => setSavedFeedback(null), 3000);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const pendingCount = players.filter((p) => p.status === 'pool').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;
  const unsoldCount = players.filter((p) => p.status === 'unsold').length;

  useEffect(() => {
    saveStoredLeagueBranding({
      leagueName: settings.tournamentName || 'ZBSM ELITE CUP 2026',
      leagueLogo: settings.leagueLogo || '',
      cardHeaderTitle: settings.cardHeaderTitle || 'PLAYER PROFILE',
      cardStampText: settings.cardStampText || 'PLAYER CONFIRMED',
    });
  }, [
    settings.tournamentName,
    settings.leagueLogo,
    settings.cardHeaderTitle,
    settings.cardStampText,
  ]);

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract (2-tier responsive on mobile so nav tabs never clip) */}
      <header className="sticky top-0 z-30 bg-[#090C12]/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2.5 lg:gap-8">
        <div className="flex items-center gap-2.5 min-w-0 max-w-[195px] sm:max-w-[270px] lg:max-w-none shrink-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-7 h-7 object-contain rounded shrink-0"
            />
          )}
          <span className="text-sm sm:text-base font-display font-bold tracking-tight text-white whitespace-nowrap truncate">
            {settings.tournamentName}
          </span>
        </div>

        <nav
          className="order-3 w-full lg:order-none lg:w-auto lg:flex-1 lg:justify-center border-t border-white/10 pt-2 lg:border-t-0 lg:pt-0 flex items-center gap-5 lg:gap-5 overflow-x-auto"
          aria-label="Host Sections"
        >
          {(
            [
              ['stage', 'Stage Control'],
              ['roster', 'Roster & Import'],
              ['cards', 'Player Card Download'],
              ['teams', 'Teams & Purses'],
              ['branding', 'League Settings'],
              ['drive', 'Drive & Cloud'],
              ['studio', '3D & Audio'],
              ['export', 'Export & Summary'],
              ['pins', 'Access PINs'],
            ] as Array<[HostTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`py-1 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabId
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="order-2 lg:order-none flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="px-3 sm:px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Switch Role
          </button>
          <ThreeDotMenu
            label="Host workspace options"
            items={[
              ...(filteredQueue.length > 0 && !isSpinning
                ? [
                    {
                      id: 'spin-random',
                      label: 'Spin Next Random Player',
                      icon: Dices,
                      onClick: () => {
                        setActiveTab('stage');
                        handleRandomSpin();
                      },
                    },
                  ]
                : []),
              ...(currentPlayer && (auction.status === 'bidding' || auction.status === 'paused')
                ? [
                    {
                      id: 'toggle-pause',
                      label: auction.status === 'paused' ? 'Resume Lot Timer' : 'Pause Lot Timer',
                      icon: auction.status === 'paused' ? Play : Pause,
                      onClick: () => void onAction('auction:toggle_pause'),
                    },
                    {
                      id: 'reset-timer',
                      label: 'Reset Lot Timer',
                      icon: RotateCcw,
                      onClick: () => void onAction('auction:reset_timer'),
                    },
                  ]
                : []),
              ...(auction.bids.length > 0
                ? [
                    {
                      id: 'undo-bid',
                      label: 'Undo Last Bid',
                      icon: Undo2,
                      onClick: () => {
                        playAuctionSound('undo', soundEnabled);
                        void onAction('auction:undo_bid');
                      },
                    },
                  ]
                : []),
              ...(unsoldCount > 0
                ? [
                    {
                      id: 'reopen-unsold',
                      label: `Re-open Unsold (${unsoldCount})`,
                      icon: RefreshCw,
                      onClick: () => void onAction('auction:requeue_unsold'),
                    },
                  ]
                : []),
              ...(currentPlayer
                ? [
                    {
                      id: 'clear-stage',
                      label: 'Clear Auction Stage',
                      icon: XCircle,
                      onClick: () => void onAction('auction:clear_stage'),
                    },
                  ]
                : []),
              {
                id: 'add-team',
                label: 'Add / Register Team',
                icon: Plus,
                dividerBefore: true,
                onClick: () => {
                  resetTeamForm();
                  setActiveTab('teams');
                },
              },
              {
                id: 'add-player',
                label: 'Register / Import Players',
                icon: Users,
                onClick: () => setActiveTab('roster'),
              },
              {
                id: 'copy-registration-link',
                label: 'Copy Player Registration Link',
                icon: Copy,
                onClick: () => void handleCopyRegistrationLink(),
              },
              ...(onOpenRegistrationPortal
                ? [
                    {
                      id: 'open-registration-portal',
                      label: 'Open Registration Portal',
                      icon: ExternalLink,
                      onClick: onOpenRegistrationPortal,
                    },
                  ]
                : []),
              {
                id: 'toggle-auto-lock',
                label: `Auto-Lock at 0s: ${settings.autoHammerOnExpiry ?? true ? 'On' : 'Off'}`,
                icon: CheckCircle2,
                dividerBefore: true,
                onClick: () =>
                  void onAction('settings:update', {
                    autoHammerOnExpiry: !(settings.autoHammerOnExpiry ?? true),
                  }),
              },
              {
                id: 'toggle-manager-bid',
                label: settings.allowManagerSelfBid
                  ? 'Lock Manager Self-Bidding'
                  : 'Unlock Manager Self-Bidding',
                icon: settings.allowManagerSelfBid ? Lock : Unlock,
                onClick: () =>
                  void onAction('settings:update', {
                    allowManagerSelfBid: !settings.allowManagerSelfBid,
                  }),
              },
              {
                id: 'toggle-sound',
                label: soundEnabled ? 'Mute Stage Audio' : 'Enable Stage Audio',
                icon: soundEnabled ? VolumeX : Volume2,
                onClick: () => setSoundEnabled((s) => !s),
              },
              {
                id: 'fullscreen',
                label: 'Toggle Fullscreen',
                icon: Maximize2,
                onClick: toggleFullscreen,
              },
              {
                id: 'nav-stage',
                label: 'Stage Control',
                icon: Gavel,
                dividerBefore: true,
                onClick: () => setActiveTab('stage'),
              },
              {
                id: 'nav-roster',
                label: 'Roster & Import',
                icon: Users,
                onClick: () => setActiveTab('roster'),
              },
              {
                id: 'nav-cards',
                label: 'Player Card Download',
                icon: IdCard,
                onClick: () => setActiveTab('cards'),
              },
              {
                id: 'nav-teams',
                label: 'Teams & Purses',
                icon: Trophy,
                onClick: () => setActiveTab('teams'),
              },
              {
                id: 'nav-branding',
                label: 'League Settings',
                icon: Palette,
                onClick: () => setActiveTab('branding'),
              },
              {
                id: 'nav-drive',
                label: 'Google Drive & Cloud Sync',
                icon: Cloud,
                onClick: () => setActiveTab('drive'),
              },
              {
                id: 'nav-studio',
                label: '3D Trophy & Audio Studio',
                icon: Box,
                onClick: () => setActiveTab('studio'),
              },
              {
                id: 'nav-export',
                label: 'Export & Summary',
                icon: ImageDown,
                onClick: () => setActiveTab('export'),
              },
              {
                id: 'nav-pins',
                label: 'Access PINs & Settings',
                icon: KeyRound,
                onClick: () => setActiveTab('pins'),
              },
              {
                id: 'reset-all-prompt',
                label: 'Reset All Sales & Purses',
                icon: Trash2,
                danger: true,
                onClick: () => {
                  setConfirmResetAll(true);
                  setActiveTab('pins');
                },
              },
              {
                id: 'logout',
                label: 'Switch Role',
                icon: LogOut,
                dividerBefore: true,
                onClick: onLogout,
              },
            ]}
          />
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        {/* Contextual Sub-header Strip (no pills, clean unboxed metadata) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-amber-400">Host Admin Console</span>
            <span aria-hidden="true">·</span>
            <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
              {connectionState === 'connected' ? 'Live Sync Active' : 'Reconnecting'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Connected: {presence.host} Host / {presence.manager} Managers / {presence.stage} Stage /{' '}
              {presence.viewer} Viewers
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono tabular-nums">
            <span>Pool: {players.length}</span>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('pool');
                  setActiveTab('roster');
                }}
                className="text-amber-400 hover:text-amber-300 underline font-sans font-semibold"
              >
                {pendingCount} Pending Approval
              </button>
            )}
            <span>Live Pool: {availableQueue.length}</span>
            <span>Sold: {soldCount}</span>
            <span>Unsold: {unsoldCount}</span>
            <button
              type="button"
              onClick={() => setHidePrivateInfo((v) => !v)}
              aria-pressed={hidePrivateInfo}
              className={`ml-2 px-2.5 py-1 rounded-md border flex items-center gap-1.5 font-sans transition-colors ${
                hidePrivateInfo
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 hover:border-white/30 text-slate-300'
              }`}
            >
              {hidePrivateInfo ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>প্রাইভেট তথ্য লুকাও</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  <span>প্রাইভেট তথ্য দেখানো হচ্ছে</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="ml-2 px-2.5 py-1 rounded-md border border-white/15 hover:border-white/30 text-slate-200 flex items-center gap-1.5 font-sans"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  <span>Muted</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-medium text-red-300 hover:text-white underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {savedFeedback && (
          <div className="px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200">
            {savedFeedback}
          </div>
        )}

        {/* TAB 1: LIVE STAGE CONTROL */}
        {activeTab === 'stage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Active Lot + Floor Bidding + Hammer */}
            <div className="lg:col-span-8 space-y-6">
              <section className="bg-[#111622] border border-white/10 rounded-xl p-6">
                {isSpinning && spinPreviewPlayer ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="flex justify-center">
                      <PlayerAvatar
                        name={spinPreviewPlayer.name}
                        photo={spinPreviewPlayer.photo}
                        size="lg"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-amber-400">Spinning Lot Wheel...</p>
                      <h2 className="mt-1 text-2xl font-display font-bold text-white">
                        {spinPreviewPlayer.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        {spinPreviewPlayer.batch} · {spinPreviewPlayer.category}
                      </p>
                    </div>
                  </div>
                ) : !currentPlayer ? (
                  <div className="py-12 text-center space-y-5">
                    <Gavel className="w-10 h-10 text-amber-400 mx-auto" />
                    <div>
                      <h2 className="text-xl font-display font-bold text-white">
                        Stage Ready for Next Lot
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Spin a random player from your filtered pool or pick manually from the
                        Available Queue.
                      </p>
                    </div>
                    {filteredQueue.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleRandomSpin}
                          className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 transition-colors"
                        >
                          <Dices className="w-4 h-4" />
                          <span>Random Spin Next Player</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('auction:select_player', { playerId: filteredQueue[0].id })
                          }
                          className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-white font-semibold text-sm transition-colors"
                        >
                          Put Next in Order ({filteredQueue[0].name})
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Player Header + Timer */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-white/10">
                      <div className="flex items-center gap-5 min-w-0">
                        <PlayerAvatar
                          name={currentPlayer.name}
                          photo={currentPlayer.photo}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">
                            Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                            {currentPlayer.category}
                            {!hidePrivateInfo && currentPlayer.age ? ` · Age ${currentPlayer.age}` : ''}
                          </p>
                          <h2 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white truncate">
                            {currentPlayer.name}
                          </h2>
                          {!hidePrivateInfo &&
                            (currentPlayer.jerseyNumber ||
                              currentPlayer.jerseyName ||
                              currentPlayer.jerseySize ||
                              currentPlayer.registrationCode) && (
                              <p className="mt-1 text-xs font-mono text-amber-300/90">
                                {[
                                  currentPlayer.jerseyNumber ? `#${currentPlayer.jerseyNumber}` : null,
                                  currentPlayer.jerseyName || null,
                                  currentPlayer.jerseySize ? `Size ${currentPlayer.jerseySize}` : null,
                                  currentPlayer.registrationCode || null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          {!hidePrivateInfo && currentPlayer.mobileNumber && (
                            <p className="mt-0.5 text-xs font-mono text-emerald-300/90 flex items-center gap-1">
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>{currentPlayer.mobileNumber}</span>
                            </p>
                          )}
                          <p className="mt-1 text-sm text-slate-300 font-mono tabular-nums">
                            Base Price: {formatCurrency(currentPlayer.basePrice, currency)}
                          </p>
                          {!hidePrivateInfo && currentPlayer.notes && (
                            <p className="mt-1 text-xs text-slate-400 truncate">
                              {currentPlayer.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-xs text-slate-400">Lot Timer</p>
                          <p
                            className={`text-4xl font-mono font-bold tabular-nums ${
                              auction.timerSeconds <= 5
                                ? 'text-red-400'
                                : auction.status === 'paused'
                                  ? 'text-amber-300'
                                  : 'text-white'
                            }`}
                          >
                            {auction.timerSeconds}s
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {auction.status === 'bidding' || auction.status === 'paused' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onAction('auction:toggle_pause')}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
                              >
                                {auction.status === 'paused' ? (
                                  <>
                                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Start</span>
                                  </>
                                ) : (
                                  <>
                                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Pause</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onAction('auction:extend_timer', { seconds: 10 })}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-mono font-semibold text-amber-300 flex items-center gap-1 whitespace-nowrap"
                              >
                                <span>+10s</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onAction('auction:reset_timer')}
                                className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reset</span>
                              </button>
                            </>
                          ) : null}
                          <ThreeDotMenu
                            label="Active lot controls"
                            items={[
                              ...(auction.status === 'bidding' || auction.status === 'paused'
                                ? [
                                    {
                                      id: 'lot-pause-resume',
                                      label:
                                        auction.status === 'paused'
                                          ? 'Resume Timer'
                                          : 'Pause Timer',
                                      icon: auction.status === 'paused' ? Play : Pause,
                                      onClick: () => void onAction('auction:toggle_pause'),
                                    },
                                    {
                                      id: 'lot-extend-timer',
                                      label: 'Extend Timer (+10s)',
                                      icon: Plus,
                                      onClick: () =>
                                        void onAction('auction:extend_timer', { seconds: 10 }),
                                    },
                                    {
                                      id: 'lot-reset-timer',
                                      label: 'Reset Lot Timer',
                                      icon: RotateCcw,
                                      onClick: () => void onAction('auction:reset_timer'),
                                    },
                                    {
                                      id: 'lot-undo-bid',
                                      label: 'Undo Last Bid',
                                      icon: Undo2,
                                      disabled: auction.bids.length === 0,
                                      onClick: () => {
                                        playAuctionSound('undo', soundEnabled);
                                        void onAction('auction:undo_bid');
                                      },
                                    },
                                    {
                                      id: 'lot-hammer-sold',
                                      label: 'Hammer SOLD',
                                      icon: CheckCircle2,
                                      disabled: !leadingTeam,
                                      dividerBefore: true,
                                      onClick: () => void onAction('auction:mark_sold'),
                                    },
                                    {
                                      id: 'lot-hammer-unsold',
                                      label: 'Hammer UNSOLD',
                                      icon: XCircle,
                                      onClick: () => void onAction('auction:mark_unsold'),
                                    },
                                  ]
                                : []),
                              ...(unsoldCount > 0
                                ? [
                                    {
                                      id: 'lot-reopen-unsold',
                                      label: `Re-open Unsold (${unsoldCount})`,
                                      icon: RefreshCw,
                                      dividerBefore: true,
                                      onClick: () => void onAction('auction:requeue_unsold'),
                                    },
                                  ]
                                : []),
                              {
                                id: 'lot-clear-stage',
                                label: 'Clear Stage',
                                icon: XCircle,
                                danger: true,
                                onClick: () => void onAction('auction:clear_stage'),
                              },
                            ]}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Current Bid & Leading Team Readout */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                        <p className="text-xs text-slate-400">
                          {auction.highestBidderTeamId ? 'Current Highest Bid' : 'Opening Ask'}
                        </p>
                        <p className="mt-1 text-3xl font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(
                            auction.highestBidderTeamId
                              ? auction.currentBid
                              : currentPlayer.basePrice,
                            currency,
                          )}
                        </p>
                        <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                          Next step from {formatCurrency(nextMinBid, currency)}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400">Leading Franchise</p>
                          <p className="mt-1 text-xl font-display font-bold text-white truncate">
                            {leadingTeam ? leadingTeam.name : 'No Bids Placed Yet'}
                          </p>
                          <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                            {leadingTeam
                              ? `Purse ${formatCurrency(leadingTeam.purseRemaining, currency)} · ${getTeamSquadCount(leadingTeam.id, players)}/${leadingTeam.maxSquadSize}`
                              : auction.status === 'sold_stamp'
                                ? 'Hammered SOLD'
                                : auction.status === 'unsold_stamp'
                                  ? 'Marked UNSOLD'
                                  : auction.status === 'paused'
                                    ? 'Bidding Paused'
                                    : 'Live Bidding Open'}
                          </p>
                        </div>
                        {leadingTeam && <TeamBadge team={leadingTeam} size="md" />}
                      </div>
                    </div>

                    {/* Host Floor Bid Console (Bid on behalf of any team) */}
                    {(auction.status === 'bidding' || auction.status === 'paused') && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs font-semibold text-slate-300">
                              Bid Increment Step:
                            </h3>
                            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10">
                              {settings.bidIncrements.map((inc) => (
                                <button
                                  key={inc}
                                  type="button"
                                  onClick={() => setSelectedIncrement(inc)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold whitespace-nowrap transition-colors ${
                                    activeIncrement === inc
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'text-slate-400 hover:text-white'
                                  }`}
                                >
                                  +{formatCurrency(inc, currency)}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setInlineStepsText(settings.bidIncrements.join(', '));
                                setEditingStepsInline((v) => !v);
                              }}
                              className="text-xs text-slate-400 hover:text-white underline whitespace-nowrap"
                            >
                              {editingStepsInline ? 'Close' : 'Edit Steps'}
                            </button>
                          </div>

                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={settings.autoHammerOnExpiry ?? true}
                                onChange={(e) =>
                                  onAction('settings:update', {
                                    autoHammerOnExpiry: e.target.checked,
                                  })
                                }
                                className="w-3.5 h-3.5 accent-amber-500"
                              />
                              <span>Auto-lock at 0s</span>
                            </label>

                            {auction.bids.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  playAuctionSound('undo', soundEnabled);
                                  void onAction('auction:undo_bid');
                                }}
                                className="text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span>Undo Last Bid</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {editingStepsInline && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const parsed = inlineStepsText
                                .split(',')
                                .map((s) => Math.round(Number(s.trim())))
                                .filter((n) => Number.isFinite(n) && n > 0)
                                .slice(0, 5);
                              if (parsed.length > 0) {
                                const ok = await onAction('settings:update', {
                                  bidIncrements: parsed,
                                });
                                if (ok) {
                                  setIncrementsDraft(parsed.join(', '));
                                  setSelectedIncrement(parsed[0]);
                                  setEditingStepsInline(false);
                                }
                              }
                            }}
                            className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-[#090C12] border border-white/10"
                          >
                            <label className="text-xs text-slate-400 whitespace-nowrap">
                              Steps:
                            </label>
                            <input
                              type="text"
                              value={inlineStepsText}
                              onChange={(e) => setInlineStepsText(e.target.value)}
                              placeholder="500, 1000, 2000, 5000"
                              className="flex-1 min-w-[180px] h-8 px-2.5 rounded-md bg-[#111622] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="submit"
                              className="h-8 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
                            >
                              Apply Steps
                            </button>
                          </form>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {teams.map((team) => {
                            const isLeading = auction.highestBidderTeamId === team.id;
                            const maxAllowed = computeMaxBidForTeam(
                              team,
                              players,
                              settings.reserveMinBasePerSlot,
                            );
                            const squadCount = getTeamSquadCount(team.id, players);
                            const isFull = squadCount >= team.maxSquadSize;
                            const nextBidAmt =
                              auction.highestBidderTeamId === null
                                ? currentPlayer.basePrice
                                : auction.currentBid + activeIncrement;
                            const cantAfford = nextBidAmt > maxAllowed;
                            const disabled = isLeading || isFull || cantAfford;

                            return (
                              <div
                                key={team.id}
                                className="p-3.5 rounded-xl bg-[#090C12] border border-white/10 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <TeamBadge team={team} size="sm" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-white truncate">
                                      {team.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums truncate">
                                      Purse {formatCurrency(team.purseRemaining, currency)} ·{' '}
                                      {squadCount}/{team.maxSquadSize}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => handleFloorBid(team, activeIncrement)}
                                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-slate-800 disabled:hover:text-slate-300 text-xs font-mono font-semibold text-white transition-colors whitespace-nowrap"
                                  >
                                    {isLeading
                                      ? 'Leading'
                                      : isFull
                                        ? 'Full'
                                        : formatCurrency(nextBidAmt, currency)}
                                  </button>
                                  <ThreeDotMenu
                                    label={`Control options for ${team.name}`}
                                    items={[
                                      {
                                        id: 'bid-step',
                                        label: `Place Bid (${formatCurrency(nextBidAmt, currency)})`,
                                        icon: Gavel,
                                        disabled,
                                        onClick: () => void handleFloorBid(team, activeIncrement),
                                      },
                                      {
                                        id: 'edit-team',
                                        label: 'Edit Team, Logo & Purse',
                                        icon: Pencil,
                                        onClick: () => {
                                          loadTeamIntoForm(team);
                                          setActiveTab('teams');
                                        },
                                      },
                                      {
                                        id: 'squad-card',
                                        label: 'Official Squad Card',
                                        icon: ImageDown,
                                        onClick: () => setPreviewTeamCardId(team.id),
                                      },
                                      ...(teams.length > 2
                                        ? [
                                            {
                                              id: 'delete-team',
                                              label: 'Delete Team',
                                              icon: Trash2,
                                              danger: true,
                                              onClick: () =>
                                                void onAction('teams:delete', { teamId: team.id }),
                                            },
                                          ]
                                        : []),
                                    ]}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Hammer Controls */}
                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {auction.status === 'bidding' || auction.status === 'paused' ? (
                          <>
                            <button
                              type="button"
                              disabled={!leadingTeam}
                              onClick={() => onAction('auction:mark_sold')}
                              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Hammer SOLD</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAction('auction:mark_unsold')}
                              className="px-5 py-2.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Hammer UNSOLD</span>
                            </button>
                          </>
                        ) : (
                          <>
                            {filteredQueue.length > 0 && (
                              <button
                                type="button"
                                onClick={handleRandomSpin}
                                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                              >
                                <Dices className="w-4 h-4" />
                                <span>Spin Next Player</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (filteredQueue.length > 0) {
                                  void onAction('auction:select_player', {
                                    playerId: filteredQueue[0].id,
                                  });
                                } else {
                                  void onAction('auction:clear_stage');
                                }
                              }}
                              className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-white font-semibold text-sm whitespace-nowrap transition-colors"
                            >
                              {filteredQueue.length > 0
                                ? `Next: ${filteredQueue[0].name}`
                                : 'Clear Stage'}
                            </button>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onAction('auction:clear_stage')}
                        className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap transition-colors"
                      >
                        Clear Stage
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Recent Bid Trail for Current Lot */}
              {auction.bids.length > 0 && (
                <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-display font-bold text-white">
                    Current Lot Bid History
                  </h3>
                  <div className="divide-y divide-white/10">
                    {auction.bids.slice(0, 6).map((b) => (
                      <div key={b.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: b.teamColor }}
                          />
                          <span className="font-medium text-white">{b.teamName}</span>
                          <span className="text-xs text-slate-400">
                            · {b.placedByRole === 'manager' ? 'Manager Desk' : 'Host Floor'}
                          </span>
                        </div>
                        <span className="font-mono font-semibold text-amber-400 tabular-nums">
                          {formatCurrency(b.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {/* Teams, Logos & Purses Control Overview */}
              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Teams, Logos &amp; Purses ({teams.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Live franchise budgets, logos, and squad capacity at a glance.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        resetTeamForm();
                        setActiveTab('teams');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Team</span>
                    </button>
                    <ThreeDotMenu
                      label="Team & purse control options"
                      items={[
                        {
                          id: 'ctrl-add-team',
                          label: 'Add / Register New Team',
                          icon: Plus,
                          onClick: () => {
                            resetTeamForm();
                            setActiveTab('teams');
                          },
                        },
                        {
                          id: 'ctrl-manage-teams',
                          label: 'Manage All Teams & Purses',
                          icon: Trophy,
                          onClick: () => setActiveTab('teams'),
                        },
                        {
                          id: 'ctrl-export-cards',
                          label: 'Export & Squad Cards',
                          icon: ImageDown,
                          onClick: () => setActiveTab('export'),
                        },
                        {
                          id: 'ctrl-reset-purses',
                          label: 'Reset All Sales & Purses',
                          icon: Trash2,
                          danger: true,
                          onClick: () => {
                            setConfirmResetAll(true);
                            setActiveTab('pins');
                          },
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {teams.map((team) => {
                    const squadCount = getTeamSquadCount(team.id, players);
                    const isOnline = presence.teamManagersOnline.includes(team.id);
                    const isLeading = auction.highestBidderTeamId === team.id;
                    const spent = Math.max(0, team.purseTotal - team.purseRemaining);
                    const spentPct =
                      team.purseTotal > 0
                        ? Math.min(100, Math.round((spent / team.purseTotal) * 100))
                        : 0;
                    return (
                      <div
                        key={team.id}
                        className={`p-3.5 rounded-xl bg-[#090C12] border space-y-2.5 ${
                          isLeading ? 'border-amber-400/60' : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <TeamBadge team={team} size="md" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {team.name}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400 truncate">
                                {team.shortCode} ·{' '}
                                <span className={isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                                  {isOnline ? 'Online' : 'Offline'}
                                </span>
                                {isLeading ? ' · Leading' : ''}
                              </p>
                            </div>
                          </div>

                          <ThreeDotMenu
                            label={`Manage ${team.name}`}
                            items={[
                              {
                                id: 'edit-team-logo-purse',
                                label: 'Edit Team, Logo & Purse',
                                icon: Pencil,
                                onClick: () => {
                                  loadTeamIntoForm(team);
                                  setActiveTab('teams');
                                },
                              },
                              {
                                id: 'view-squad-card',
                                label: 'Official Squad Card',
                                icon: ImageDown,
                                onClick: () => setPreviewTeamCardId(team.id),
                              },
                              {
                                id: 'add-another-team',
                                label: 'Add New Team',
                                icon: Plus,
                                onClick: () => {
                                  resetTeamForm();
                                  setActiveTab('teams');
                                },
                              },
                              ...(teams.length > 2
                                ? [
                                    {
                                      id: 'delete-team',
                                      label: 'Delete Team',
                                      icon: Trash2,
                                      danger: true,
                                      onClick: () =>
                                        void onAction('teams:delete', { teamId: team.id }),
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs font-mono tabular-nums pt-1 border-t border-white/10">
                          <div>
                            <span className="text-slate-400 font-sans mr-1.5">Purse:</span>
                            <span className="font-bold text-amber-400">
                              {formatCurrency(team.purseRemaining, currency)}
                            </span>
                            <span className="text-slate-500 ml-1">
                              / {formatCurrency(team.purseTotal, currency)}
                            </span>
                          </div>
                          <span className="text-slate-200 font-semibold">
                            {squadCount}/{team.maxSquadSize}
                          </span>
                        </div>

                        <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${spentPct}%`, backgroundColor: team.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right 4 Cols: Available Queue + Activity Log */}
            <div className="lg:col-span-4 space-y-6">
              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-white">
                    Available Queue ({filteredQueue.length})
                  </h3>
                  <div className="flex items-center gap-3">
                    {filteredQueue.length > 0 && (
                      <button
                        type="button"
                        disabled={isSpinning}
                        onClick={handleRandomSpin}
                        className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{isSpinning ? 'Spinning...' : 'Spin Random'}</span>
                      </button>
                    )}
                    {unsoldCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onAction('auction:requeue_unsold')}
                        className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                      >
                        Re-open Unsold ({unsoldCount})
                      </button>
                    )}
                  </div>
                </div>

                {/* Batch & Category Filters */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter queue by batch"
                    value={queueBatchFilter}
                    onChange={(e) => setQueueBatchFilter(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">All Batches</option>
                    {availableBatches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter queue by category"
                    value={queueCategoryFilter}
                    onChange={(e) => setQueueCategoryFilter(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">All Categories</option>
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredQueue.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No available players match the active filters.
                  </p>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/10">
                    {filteredQueue.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {p.name}
                              {!hidePrivateInfo && p.age ? (
                                <span className="ml-2 text-[11px] font-mono text-slate-400 font-normal">
                                  Age {p.age}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {[
                                p.batch,
                                p.category,
                                !hidePrivateInfo && p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                                !hidePrivateInfo && p.jerseyName ? p.jerseyName : null,
                                !hidePrivateInfo && p.jerseySize ? `Size ${p.jerseySize}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}{' '}
                              ·{' '}
                              <span className="font-mono">
                                {formatCurrency(p.basePrice, currency)}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAction('auction:select_player', { playerId: p.id })}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
                        >
                          On Block
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-white">Auction Activity Log</h3>
                <div className="max-h-64 overflow-y-auto divide-y divide-white/10">
                  {activityLog.slice(0, 20).map((entry) => (
                    <div key={entry.id} className="py-2 text-xs">
                      <span className="text-slate-500 font-mono mr-2">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                      <span
                        className={
                          entry.type === 'sold'
                            ? 'text-emerald-300 font-medium'
                            : entry.type === 'unsold'
                              ? 'text-red-300'
                              : 'text-slate-300'
                        }
                      >
                        {hidePrivateInfo
                          ? entry.message
                              .replace(/\s*\[[^\]]+\]/g, '')
                              .replace(/,\s*#[^\s)]+(?:\s+[A-Z0-9]+)?/gi, '')
                              .replace(/(\+?88)?01[3-9]\d{8}/g, '[hidden]')
                          : entry.message}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: ROSTER, REGISTRATION & IMPORTER */}
        {activeTab === 'roster' && (
          <div className="space-y-6">
            {/* Shareable Standalone Player Registration Portal Card */}
            <section className="bg-[#111622] border border-amber-400/25 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <h3 className="text-sm font-display font-bold text-white">
                      Shareable Player Registration Portal
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    Separate public link where players register their name, photo, category, jersey size &amp; number, and confirmation mobile number without accessing the auction area.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={settings.registrationOpen ?? true}
                    onChange={(e) =>
                      void onAction('settings:update', { registrationOpen: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className={settings.registrationOpen ?? true ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {settings.registrationOpen ?? true ? 'Accepting Registrations' : 'Registration Closed'}
                  </span>
                </label>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  readOnly
                  aria-label="Shareable player registration link"
                  value={registrationShareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-amber-200 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyRegistrationLink()}
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedRegLink ? 'Copied!' : 'Copy Registration Link'}</span>
                </button>
                {onOpenRegistrationPortal && (
                  <button
                    type="button"
                    onClick={onOpenRegistrationPortal}
                    className="h-10 px-4 rounded-lg border border-white/15 hover:border-white/30 text-slate-200 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                    <span>Open Registration Page</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={exportingRosterPdf || players.length === 0}
                  onClick={() => void handleExportAllPlayersPdf()}
                  className="h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{exportingRosterPdf ? 'Generating PDF...' : 'Export All Players (PDF)'}</span>
                </button>
              </div>

              {/* 100+ Player Capacity Tracker & 1-Click Full Exports */}
              <div className="pt-3 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-semibold">
                      Registration Capacity:{' '}
                      <span className="font-mono text-amber-400 tabular-nums">
                        {players.length} / {settings.maxRegistrations ?? 100}
                      </span>{' '}
                      players
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Max Limit:</span>
                      <select
                        value={settings.maxRegistrations ?? 100}
                        onChange={(e) =>
                          void onAction('settings:update', {
                            maxRegistrations: Number(e.target.value),
                          })
                        }
                        className="h-7 px-2 rounded bg-[#090C12] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-amber-400"
                      >
                        {[50, 100, 150, 200, 300, 500].map((cap) => (
                          <option key={cap} value={cap}>
                            {cap} players
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#090C12] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (players.length / Math.max(1, settings.maxRegistrations ?? 100)) * 100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {authToken && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={players.length === 0}
                      onClick={() => {
                        void fetch('/api/export/roster.csv', {
                          headers: { Authorization: `Bearer ${authToken}` },
                        })
                          .then(async (r) => {
                            if (!r.ok) return;
                            const blob = await r.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'zbsm-full-roster.csv';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                          })
                          .catch(() => {});
                      }}
                      className="h-9 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/30 disabled:opacity-40 text-emerald-300 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Excel / CSV ({players.length})</span>
                    </button>
                    <button
                      type="button"
                      disabled={players.length === 0}
                      onClick={() => {
                        void fetch('/api/export/backup.json', {
                          headers: { Authorization: `Bearer ${authToken}` },
                        })
                          .then(async (r) => {
                            if (!r.ok) return;
                            const blob = await r.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'zbsm-full-backup.json';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                          })
                          .catch(() => {});
                      }}
                      className="h-9 px-3 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 disabled:opacity-40 text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5 text-sky-400" />
                      <span>Full Backup (.JSON)</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            <PlayerImporterPanel currencySymbol={currency} onImport={handleImportPlayers} />

            {/* Player Registration Form (supports photo upload/URL, playing role, pending approval toggle) */}
            <form
              onSubmit={handleAddSinglePlayer}
              className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">
                    Player Registration Form
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Register players individually with batch, playing role, base price, and photo.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPlayerAutoApprove}
                    onChange={(e) => setNewPlayerAutoApprove(e.target.checked)}
                    className="w-3.5 h-3.5 accent-amber-500"
                  />
                  <span>Approve immediately into live auction pool</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Player Full Name"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  className="lg:col-span-2 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  required
                  placeholder="Batch / Year (e.g. Batch '20)"
                  value={newPlayerBatch}
                  onChange={(e) => setNewPlayerBatch(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <select
                  aria-label="Playing Role"
                  value={newPlayerCategory}
                  onChange={(e) => setNewPlayerCategory(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="Batsman">Batsman</option>
                  <option value="Opening Batsman">Opening Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="Fast Bowler">Fast Bowler</option>
                  <option value="Spin Bowler">Spin Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Wicketkeeper">Wicketkeeper</option>
                </select>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Base Price"
                  value={newPlayerBasePrice}
                  onChange={(e) => setNewPlayerBasePrice(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{newPlayerAutoApprove ? 'Add to Pool' : 'Register (Pending)'}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  type="text"
                  placeholder="Optional Photo URL (https://...) or upload an image file"
                  value={newPlayerPhoto}
                  onChange={(e) => setNewPlayerPhoto(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-slate-300 focus:outline-none focus:border-amber-400"
                />
                <label className="h-9 px-3.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePlayerPhotoFile}
                    className="hidden"
                  />
                </label>
                {newPlayerPhoto && (
                  <div className="flex items-center gap-2 shrink-0">
                    <PlayerAvatar name={newPlayerName || 'P'} photo={newPlayerPhoto} size="sm" />
                    <button
                      type="button"
                      onClick={() => setNewPlayerPhoto('')}
                      className="text-xs text-slate-400 hover:text-red-400"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {uploadError && (
                <p className="text-xs text-red-400">{uploadError}</p>
              )}
            </form>

            {/* Full Player Roster & Approval Control Table */}
            <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search player, batch, or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={exportingRosterPdf || players.length === 0}
                    onClick={() => void handleExportAllPlayersPdf()}
                    className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-amber-400/50 disabled:opacity-50 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-amber-400" />
                    <span>{exportingRosterPdf ? 'Exporting PDF...' : 'Export Roster PDF'}</span>
                  </button>
                  {pendingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void onAction('players:approve_all')}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      Approve All Pending ({pendingCount})
                    </button>
                  )}

                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10 overflow-x-auto">
                    {(
                      [
                        ['all', 'All'],
                        ['pool', `Pending (${pendingCount})`],
                        ['available', 'Live Pool'],
                        ['sold', 'Sold'],
                        ['unsold', 'Unsold'],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                          statusFilter === st
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-3 px-2 font-medium">Player</th>
                      <th className="py-3 px-2 font-medium">Batch / Role</th>
                      <th className="py-3 px-2 font-medium text-right">Base Price</th>
                      <th className="py-3 px-2 font-medium">Approval / Status</th>
                      <th className="py-3 px-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {filteredPlayers.map((p: PlayerProfile) => {
                      const buyer = teams.find((t) => t.id === p.soldToTeamId);
                      const isApprovedForPool = p.status === 'available';
                      const canToggleApproval = p.status === 'pool' || p.status === 'available';
                      return (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3">
                              <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium text-white">
                                  {p.name}
                                  {p.age ? (
                                    <span className="ml-2 text-[11px] font-mono text-slate-400 font-normal">
                                      Age {p.age}
                                    </span>
                                  ) : null}
                                </p>
                                {(p.jerseyNumber || p.jerseyName || p.jerseySize || p.registrationCode) && (
                                  <p className="text-[11px] font-mono text-slate-400">
                                    {[
                                      p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                                      p.jerseyName ? p.jerseyName : null,
                                      p.jerseySize ? `Size ${p.jerseySize}` : null,
                                      p.registrationCode || null,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}
                                {p.mobileNumber && (
                                  <p className="text-[11px] font-mono text-emerald-300/90 flex items-center gap-1 mt-0.5">
                                    <Phone className="w-3 h-3 shrink-0" />
                                    <span>{p.mobileNumber}</span>
                                  </p>
                                )}
                                {p.notes && (
                                  <p className="text-xs text-slate-500 max-w-xs truncate">
                                    {p.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-xs text-slate-300">
                            {p.batch} · {p.category}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-200">
                            {formatCurrency(p.basePrice, currency)}
                          </td>
                          <td className="py-3 px-2 text-xs">
                            {p.status === 'sold' ? (
                              <span className="text-emerald-400 font-medium">
                                Sold to {buyer?.shortCode || 'Team'} ·{' '}
                                <span className="font-mono">
                                  {formatCurrency(p.soldPrice || 0, currency)}
                                </span>
                              </span>
                            ) : p.status === 'live' ? (
                              <span className="text-amber-400 font-semibold">Live on Stage</span>
                            ) : p.status === 'unsold' ? (
                              <span className="text-red-400">Unsold</span>
                            ) : (
                              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isApprovedForPool}
                                  disabled={!canToggleApproval}
                                  onChange={(e) =>
                                    void onAction('players:toggle_approval', {
                                      playerId: p.id,
                                      approved: e.target.checked,
                                    })
                                  }
                                  className="w-4 h-4 accent-emerald-500"
                                />
                                <span
                                  className={
                                    isApprovedForPool
                                      ? 'text-emerald-400 font-medium'
                                      : 'text-amber-300 font-medium'
                                  }
                                >
                                  {isApprovedForPool ? 'Approved (Live Pool)' : 'Pending Approval'}
                                </span>
                              </label>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right">
                            <div className="inline-flex items-center gap-2">
                              {p.status === 'pool' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onAction('players:toggle_approval', {
                                      playerId: p.id,
                                      approved: true,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold whitespace-nowrap transition-colors"
                                >
                                  Approve
                                </button>
                              )}
                              {p.status === 'available' || p.status === 'unsold' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onAction('auction:select_player', { playerId: p.id });
                                    setActiveTab('stage');
                                  }}
                                  className="px-2.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-semibold whitespace-nowrap transition-colors"
                                >
                                  Put on Block
                                </button>
                              ) : null}
                              <ThreeDotMenu
                                label={`Actions for ${p.name}`}
                                items={[
                                  ...(p.status === 'available' || p.status === 'unsold'
                                    ? [
                                        {
                                          id: 'put-on-block',
                                          label: 'Put on Auction Block',
                                          icon: Play,
                                          onClick: () => {
                                            void onAction('auction:select_player', { playerId: p.id });
                                            setActiveTab('stage');
                                          },
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'pool'
                                    ? [
                                        {
                                          id: 'approve',
                                          label: 'Approve into Live Pool',
                                          icon: CheckCircle2,
                                          onClick: () =>
                                            void onAction('players:toggle_approval', {
                                              playerId: p.id,
                                              approved: true,
                                            }),
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'available'
                                    ? [
                                        {
                                          id: 'move-pending',
                                          label: 'Move to Pending Pool',
                                          icon: Pause,
                                          onClick: () =>
                                            void onAction('players:toggle_approval', {
                                              playerId: p.id,
                                              approved: false,
                                            }),
                                        },
                                      ]
                                    : []),
                                  ...(p.status === 'sold' || p.status === 'unsold'
                                    ? [
                                        {
                                          id: 'reset-status',
                                          label: 'Reset to Available',
                                          icon: RotateCcw,
                                          onClick: () =>
                                            void onAction('players:reset_status', { playerId: p.id }),
                                        },
                                      ]
                                    : []),
                                  {
                                    id: 'delete-player',
                                    label: 'Delete Player',
                                    icon: Trash2,
                                    danger: true,
                                    onClick: () =>
                                      void onAction('players:delete', { playerId: p.id }),
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: TEAMS & PURSES */}
        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveTeam}
              className="lg:col-span-4 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-display font-bold text-white">
                  {editingTeamId ? 'Edit Franchise Team' : 'Add Franchise Team'}
                </h3>
                {editingTeamId && (
                  <button
                    type="button"
                    onClick={resetTeamForm}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Team Name</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Batch '18 Strikers"
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Short Code (3-4)</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={teamShort}
                    onChange={(e) => setTeamShort(e.target.value.toUpperCase())}
                    placeholder="STR"
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Manager PIN</label>
                  <input
                    type="text"
                    value={teamPin}
                    onChange={(e) => setTeamPin(e.target.value)}
                    placeholder="Auto if blank"
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Total Purse</label>
                  <input
                    type="number"
                    min={1000}
                    required
                    value={teamPurse}
                    onChange={(e) => setTeamPurse(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Max Squad Size</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={teamMaxSquad}
                    onChange={(e) => setTeamMaxSquad(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Team Logo URL or Upload (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={teamLogo}
                    onChange={(e) => setTeamLogo(e.target.value)}
                    placeholder="https://... or upload logo"
                    className="flex-1 h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <label className="h-10 px-3 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleTeamLogoFile}
                      className="hidden"
                    />
                  </label>
                </div>
                {(teamLogo || teamShort) && (
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TeamBadge
                        team={{
                          name: teamName || 'Team',
                          shortCode: teamShort || 'TM',
                          color: teamColor,
                          logo: teamLogo || undefined,
                        }}
                        size="sm"
                      />
                      <span className="text-xs text-slate-400">Crest Preview</span>
                    </div>
                    {teamLogo && (
                      <button
                        type="button"
                        onClick={() => setTeamLogo('')}
                        className="text-xs text-slate-400 hover:text-red-400"
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Franchise Color</label>
                <div className="flex items-center gap-2">
                  {TEAM_COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTeamColor(c)}
                      aria-label={`Select color ${c}`}
                      className={`w-7 h-7 rounded-md border-2 transition-transform ${
                        teamColor === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingTeam}
                className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors"
              >
                {savingTeam
                  ? 'Saving...'
                  : editingTeamId
                    ? 'Save Team Changes'
                    : 'Register & Add Team'}
              </button>
            </form>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((team) => {
                const squad = players.filter(
                  (p) => p.status === 'sold' && p.soldToTeamId === team.id,
                );
                const isOnline = presence.teamManagersOnline.includes(team.id);
                return (
                  <div
                    key={team.id}
                    className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamBadge team={team} size="md" />
                        <div className="min-w-0">
                          <h4 className="text-base font-display font-bold text-white truncate">
                            {team.name}
                          </h4>
                          <p className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{team.shortCode}</span>
                            <span aria-hidden="true">·</span>
                            <span>PIN: {team.managerPin || '—'}</span>
                            <span aria-hidden="true">·</span>
                            <span className={isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                              {isOnline ? 'Manager Online' : 'Offline'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadTeamIntoForm(team)}
                          className="px-2.5 py-1.5 rounded-md border border-white/15 hover:border-white/30 text-xs text-slate-300"
                        >
                          Edit
                        </button>
                        <ThreeDotMenu
                          label={`Options for ${team.name}`}
                          items={[
                            {
                              id: 'edit-team',
                              label: 'Edit Team, Logo & Purse',
                              icon: Pencil,
                              onClick: () => loadTeamIntoForm(team),
                            },
                            {
                              id: 'squad-card-modal',
                              label: 'Official Squad Card',
                              icon: ImageDown,
                              onClick: () => setPreviewTeamCardId(team.id),
                            },
                            {
                              id: 'open-export',
                              label: 'Open Export & Summary',
                              icon: Trophy,
                              onClick: () => setActiveTab('export'),
                            },
                            ...(teams.length > 2
                              ? [
                                  {
                                    id: 'delete-team',
                                    label: 'Delete Team',
                                    icon: Trash2,
                                    danger: true,
                                    onClick: () =>
                                      void onAction('teams:delete', { teamId: team.id }),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                      <div>
                        <span className="text-slate-400 block">Remaining Purse</span>
                        <span className="text-base font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(team.purseRemaining, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Squad Filled</span>
                        <span className="text-base font-mono font-bold text-white tabular-nums">
                          {squad.length} / {team.maxSquadSize}
                        </span>
                      </div>
                    </div>

                    {squad.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-1.5">
                        <p className="text-xs font-medium text-slate-400">Acquired Players</p>
                        {squad.map((sp) => (
                          <div key={sp.id} className="flex items-center justify-between text-xs">
                            <span className="text-slate-200 truncate">
                              {sp.name} · <span className="text-slate-500">{sp.category}</span>
                            </span>
                            <span className="font-mono text-emerald-400 tabular-nums">
                              {formatCurrency(sp.soldPrice || 0, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3B: GOOGLE DRIVE, WORKSPACE & FIRESTORE SYNC */}
        {activeTab === 'drive' && (
          <GoogleDriveImportPanel snapshot={snapshot} onAction={onAction} />
        )}

        {/* TAB 3C: 3D CHAMPIONSHIP TROPHY & AUDIO TRANSCRIPTION STUDIO */}
        {activeTab === 'studio' && (
          <div className="space-y-6">
            <Auction3DShowcase
              embedded
              tournamentName={settings.tournamentName}
              currencySymbol={currency}
              leadingTeamName={leadingTeam?.name}
              currentBid={auction.currentBid}
              currentPlayerName={currentPlayer?.name}
            />
            <AudioTranscribePanel
              tournamentName={settings.tournamentName}
              currentPlayerName={currentPlayer?.name}
            />
          </div>
        )}

        {/* TAB: PLAYER CARD DOWNLOAD & GENERATOR */}
        {activeTab === 'cards' && (
          <PlayerCardDownloadPanel
            settings={settings}
            players={players}
            onGoToRoster={() => setActiveTab('roster')}
          />
        )}

        {/* TAB: GLOBAL LEAGUE BRANDING SETTINGS */}
        {activeTab === 'branding' && (
          <LeagueBrandingPanel settings={settings} onAction={onAction} />
        )}

        {/* TAB 4: POST-AUCTION SUMMARY & FIXTURE EXPORT */}
        {activeTab === 'export' && (
          <PostAuctionExportPanel snapshot={snapshot} onAction={onAction} />
        )}

        {/* TAB 5: ACCESS PINS & SYSTEM SETTINGS */}
        {activeTab === 'pins' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSavePins}
              className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  Role Access PIN Codes
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Update PINs to isolate Host, Stage Display, and Public Viewer consoles. Team
                  Manager PINs are managed individually inside Teams &amp; Purses.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Host Admin PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={hostPinDraft}
                    onChange={(e) => setHostPinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Stage Display PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={stagePinDraft}
                    onChange={(e) => setStagePinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Public Viewer PIN</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={viewerPinDraft}
                    onChange={(e) => setViewerPinDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap transition-colors"
              >
                Update Role PINs
              </button>
            </form>

            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  Tournament &amp; Bidding Rules
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Changes sync immediately across all connected Manager, Stage, and Viewer screens.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1.5">Tournament Title</label>
                  <input
                    type="text"
                    required
                    value={tournamentDraft}
                    onChange={(e) => setTournamentDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Currency Symbol</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={currencyDraft}
                    onChange={(e) => setCurrencyDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Starting Lot Timer (sec)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={timerDraft}
                    onChange={(e) => setTimerDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Anti-Snipe Rule
                  </label>
                  <div className="h-10 px-3 rounded-lg bg-[#090C12] border border-white/10 text-xs font-mono text-emerald-400 flex items-center">
                    +5s per bid (max 60s)
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Quick Bid Steps
                  </label>
                  <input
                    type="text"
                    value={incrementsDraft}
                    onChange={(e) => setIncrementsDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Automatically lock in signing (or pass Unsold) when timer reaches 0s
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.autoHammerOnExpiry ?? true}
                    onChange={(e) =>
                      onAction('settings:update', { autoHammerOnExpiry: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Allow Team Managers to bid live from their own devices
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.allowManagerSelfBid}
                    onChange={(e) =>
                      onAction('settings:update', { allowManagerSelfBid: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-sm text-slate-200">
                    Reserve minimum base price for remaining unfilled squad slots
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.reserveMinBasePerSlot}
                    onChange={(e) =>
                      onAction('settings:update', { reserveMinBasePerSlot: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs whitespace-nowrap transition-colors"
                >
                  Save Tournament Rules
                </button>

                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="text-xs font-medium text-red-400 hover:text-red-300"
                  >
                    Reset All Sales &amp; Purses
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void onAction('auction:reset_all');
                        setConfirmResetAll(false);
                      }}
                      className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                    >
                      Confirm Full Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="px-3 py-1.5 rounded-md border border-white/15 text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </form>

            {/* Live Connected Teams Overview */}
            <div className="lg:col-span-12 bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Live Role Connections</p>
                  <p className="text-xs text-slate-400">
                    Host: {presence.host} · Team Managers: {presence.manager} · Stage Screens:{' '}
                    {presence.stage} · Public Viewers: {presence.viewer}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {teams.map((t) => {
                  const online = presence.teamManagersOnline.includes(t.id);
                  return (
                    <span key={t.id} className="text-slate-300">
                      <span className="font-mono font-semibold">{t.shortCode}</span>:{' '}
                      <span className={online ? 'text-emerald-400' : 'text-slate-500'}>
                        {online ? 'Connected' : 'Offline'}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {previewTeamCardId && (() => {
        const activeTeam = teams.find((t) => t.id === previewTeamCardId);
        if (!activeTeam) return null;
        return (
          <OfficialSquadCardModal
            team={activeTeam}
            snapshot={snapshot}
            canEdit
            onSaveSquadUpdates={(tName, updates) =>
              onAction('players:batch_update_squad', { teamName: tName, updates })
            }
            onClose={() => setPreviewTeamCardId(null)}
          />
        );
      })()}
    </div>
  );
}
```

## FILE: `src/components/LandingGatewayScreen.tsx` (150 lines)

```tsx
import { ArrowRight, FileText, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import type { PublicBootstrapInfo } from '../types/auction';

interface LandingGatewayScreenProps {
  bootstrap: PublicBootstrapInfo | null;
  onOpenRegistration: () => void;
  onOpenLogin: () => void;
}

export function LandingGatewayScreen({
  bootstrap,
  onOpenRegistration,
  onOpenLogin,
}: LandingGatewayScreenProps) {
  const tournamentName = bootstrap?.tournamentName || 'ZBSM Premier League Auction';
  const registrationOpen = bootstrap?.registrationOpen ?? true;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 relative overflow-hidden flex flex-col">
      {/* Atmospheric Broadcast Arena Backdrop */}
      <img
        src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
        alt="ZBSM Live Auction Broadcast Stage"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#090C12]/80 via-[#090C12]/88 to-[#090C12] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-white/10 px-5 sm:px-10 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-amber-400">
              Official Tournament Portal
            </p>
            <h1 className="text-base sm:text-lg font-display font-bold text-white truncate">
              {tournamentName}
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenLogin}
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#111622]/80 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-amber-400" />
            <span>Login</span>
          </button>
        </div>
      </header>

      {/* Main Centered Gateway with Two Prominent Primary Action Cards */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-12">
        <div className="w-full max-w-5xl space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-amber-400">
              {tournamentName}
            </p>
            <h2 className="text-3xl sm:text-5xl font-display font-extrabold text-white tracking-tight text-balance leading-[1.1]">
              Player Registration &amp; Live Auction Hub
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Choose Player Registration to submit your player profile and download your official A4
              PDF confirmation sheet, or select Login to enter the live auction room.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card A: Player Registration */}
            <button
              type="button"
              onClick={onOpenRegistration}
              className="group text-left bg-[#111622]/95 hover:bg-[#151B2B] border border-amber-400/35 hover:border-amber-400 rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-8 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shadow-xl shadow-black/30"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <UserPlus className="w-6 h-6 text-amber-400" />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      registrationOpen ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {registrationOpen ? 'Open for Entries' : 'Closed'}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-display font-bold text-white">
                    Player Registration
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Upload your player photo, enter your name, age, category, jersey size, jersey
                    name, jersey number, and confirmation mobile number.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Includes instant A4 Registration Sheet PDF download</span>
                </div>
              </div>

              <div className="w-full py-3.5 px-5 rounded-xl bg-amber-500 group-hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-between transition-colors">
                <span>Open Registration Form</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* Card B: Login (Host Admin, Team Manager, Stage Display, Public Viewer) */}
            <button
              type="button"
              onClick={onOpenLogin}
              className="group text-left bg-[#111622]/95 hover:bg-[#151B2B] border border-white/15 hover:border-white/35 rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-8 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shadow-xl shadow-black/30"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-slate-100" />
                  </div>
                  <span className="text-xs font-medium text-slate-400">PIN Protected</span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-display font-bold text-white">Login</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Sign in to the live auction room as Host Admin, Franchise Team Manager, Stage
                    Display big screen, or Public Viewer.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <LogIn className="w-4 h-4 text-slate-300 shrink-0" />
                  <span>Real-time synchronized bidding engine &amp; hammer controls</span>
                </div>
              </div>

              <div className="w-full py-3.5 px-5 rounded-xl bg-slate-800 group-hover:bg-white text-white group-hover:text-slate-950 font-bold text-sm flex items-center justify-between transition-colors">
                <span>Enter Auction Login</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
```

## FILE: `src/components/LeagueBrandingPanel.tsx` (280 lines)

```tsx
import { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { AuctionSettings } from '../types/auction';
import {
  DEFAULT_LEAGUE_BRANDING,
  resolveLeagueBranding,
  saveStoredLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { PlayerProfileCard } from './PlayerProfileCard';

interface LeagueBrandingPanelProps {
  settings: AuctionSettings;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export function LeagueBrandingPanel({ settings, onAction }: LeagueBrandingPanelProps) {
  const initial = resolveLeagueBranding(settings, null);
  const [leagueName, setLeagueName] = useState(initial.leagueName);
  const [leagueLogo, setLeagueLogo] = useState(initial.leagueLogo);
  const [cardHeaderTitle, setCardHeaderTitle] = useState(initial.cardHeaderTitle);
  const [cardStampText, setCardStampText] = useState(initial.cardStampText);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLeagueName(settings.tournamentName || DEFAULT_LEAGUE_BRANDING.leagueName);
    setLeagueLogo(settings.leagueLogo || '');
    setCardHeaderTitle(settings.cardHeaderTitle || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle);
    setCardStampText(settings.cardStampText || DEFAULT_LEAGUE_BRANDING.cardStampText);
  }, [
    settings.tournamentName,
    settings.leagueLogo,
    settings.cardHeaderTitle,
    settings.cardStampText,
  ]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 320, 0.88);
      setLeagueLogo(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process league logo.');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanName = leagueName.trim() || DEFAULT_LEAGUE_BRANDING.leagueName;
    const cleanHeader = cardHeaderTitle.trim() || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle;
    const cleanStamp = cardStampText.trim() || DEFAULT_LEAGUE_BRANDING.cardStampText;

    setSaving(true);
    try {
      const ok = await onAction('settings:update', {
        tournamentName: cleanName,
        leagueLogo,
        cardHeaderTitle: cleanHeader,
        cardStampText: cleanStamp,
      });
      if (ok) {
        saveStoredLeagueBranding({
          leagueName: cleanName,
          leagueLogo,
          cardHeaderTitle: cleanHeader,
          cardStampText: cleanStamp,
        });
        setNotice(
          'League branding saved! App headers, registration portal, and all Player Profile Cards now reflect these changes instantly.',
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setLeagueName(DEFAULT_LEAGUE_BRANDING.leagueName);
    setCardHeaderTitle(DEFAULT_LEAGUE_BRANDING.cardHeaderTitle);
    setCardStampText(DEFAULT_LEAGUE_BRANDING.cardStampText);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-white/10 space-y-1">
          <h2 className="text-lg font-display font-bold text-white">
            Global League Branding Settings
          </h2>
          <p className="text-xs text-slate-400">
            Update the league logo, name, and poster labels once. Changes automatically sync to
            app headers, the public registration portal, and every Player Profile Card.
          </p>
        </div>

        {/* League Logo Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-200">
            League Logo (Stored as persistent Base64 Data URL)
          </label>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex flex-wrap items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#0d1f42] border border-sky-400/40 flex items-center justify-center p-2 shrink-0 overflow-hidden">
              {leagueLogo ? (
                <img
                  src={leagueLogo}
                  alt="League logo preview"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-[10px] font-bold text-sky-300 text-center leading-tight">
                  NO LOGO
                </span>
              )}
            </div>

            <div className="flex-1 min-w-[180px] space-y-2">
              <p className="text-xs text-slate-400">
                Upload a transparent PNG or square emblem. Never uses expiring blob links.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{leagueLogo ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleLogoUpload(e)}
                    className="hidden"
                  />
                </label>
                {leagueLogo && (
                  <button
                    type="button"
                    onClick={() => setLeagueLogo('')}
                    className="px-3 py-2 rounded-lg border border-white/15 hover:border-red-400/50 text-xs text-slate-300 hover:text-red-300 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* League Name */}
        <div>
          <label
            htmlFor="brand-league-name"
            className="block text-xs font-semibold text-slate-200 mb-1.5"
          >
            League / Tournament Name
          </label>
          <input
            id="brand-league-name"
            type="text"
            maxLength={80}
            value={leagueName}
            onChange={(e) => setLeagueName(e.target.value)}
            placeholder="ZBSM ELITE CUP 2026"
            className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Card Header Title & Stamp Text */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="brand-card-header"
              className="block text-xs font-semibold text-slate-200 mb-1.5"
            >
              Card Header Title
            </label>
            <input
              id="brand-card-header"
              type="text"
              maxLength={40}
              value={cardHeaderTitle}
              onChange={(e) => setCardHeaderTitle(e.target.value)}
              placeholder="PLAYER PROFILE"
              className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label
              htmlFor="brand-stamp-text"
              className="block text-xs font-semibold text-slate-200 mb-1.5"
            >
              Stamp / Seal Badge Text
            </label>
            <input
              id="brand-stamp-text"
              type="text"
              maxLength={36}
              value={cardStampText}
              onChange={(e) => setCardStampText(e.target.value)}
              placeholder="PLAYER CONFIRMED"
              className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {notice && (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Text Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Branding...' : 'Save Global Branding'}</span>
          </button>
        </div>
      </form>

      {/* Live Reactive Poster Preview */}
      <div className="lg:col-span-6 bg-[#111622] border border-white/10 rounded-xl p-6 flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <p className="text-sm font-display font-bold text-white">Live Poster Card Preview</p>
          <span className="text-[11px] font-mono text-sky-400">480 × 600 · 4:5</span>
        </div>

        <div className="w-full flex justify-center overflow-hidden">
          <div className="origin-top scale-[0.62] sm:scale-[0.76] xl:scale-[0.86] -mb-[228px] sm:-mb-[144px] xl:-mb-[84px]">
            <PlayerProfileCard
              leagueName={leagueName}
              leagueLogo={leagueLogo}
              cardHeaderTitle={cardHeaderTitle}
              stampText={cardStampText}
              playerName="MOBAROK AKONDO"
              roleLabel="ALLROUNDER"
              playerIdLabel="#ZBSM24"
              basePriceLabel={`${settings.currencySymbol || '৳'}5,000`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
```

## FILE: `src/components/OfficialSquadCardModal.tsx` (636 lines)

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImageDown,
  Pencil,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  formatCurrency,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';
import {
  exportSquadCardDomToPng,
  getTeamSquad,
  resolveImageToDataUrl,
  slugifyFilename,
} from '../utils/auctionExporter';

const JERSEY_SIZES = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const CATEGORY_SUGGESTIONS = [
  'Opening Batsman',
  'Batsman',
  'Fast Bowler',
  'Spin Bowler',
  'Bowler',
  'All-Rounder',
  'Wicketkeeper',
];
const LOCAL_OVERRIDES_KEY = 'zbsm_squad_card_overrides_v1';

interface SquadPlayerDraft {
  id: string;
  name: string;
  photo: string;
  batch: string;
  category: string;
  playingStyle: string;
  jerseyNumber: string;
  jerseySize: string;
  soldPrice: number;
}

interface OfficialSquadCardModalProps {
  team: Team;
  snapshot: AuctionSnapshot;
  canEdit: boolean;
  onSaveSquadUpdates?: (
    teamName: string,
    updates: Array<{
      id: string;
      name: string;
      batch: string;
      category: string;
      playingStyle: string;
      jerseyNumber: string;
      jerseySize: string;
      soldPrice: number;
    }>,
  ) => Promise<boolean>;
  onClose: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buildDrafts(
  squad: PlayerProfile[],
  teamId: string,
  allowLocalOverrides: boolean,
): SquadPlayerDraft[] {
  let savedOverrides: Record<string, Partial<SquadPlayerDraft>> = {};
  if (allowLocalOverrides) {
    try {
      const raw = localStorage.getItem(LOCAL_OVERRIDES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, Record<string, Partial<SquadPlayerDraft>>>;
        savedOverrides = parsed[teamId] || {};
      }
    } catch {
      savedOverrides = {};
    }
  }

  return squad.map((p) => {
    const local = allowLocalOverrides ? savedOverrides[p.id] : undefined;
    return {
      id: p.id,
      name: p.name || local?.name || '',
      photo: p.photo || '',
      batch: p.batch || local?.batch || '',
      category: p.category || local?.category || '',
      playingStyle: p.playingStyle ?? local?.playingStyle ?? p.notes ?? '',
      jerseyNumber: p.jerseyNumber ?? local?.jerseyNumber ?? '',
      jerseySize: p.jerseySize ?? local?.jerseySize ?? '',
      soldPrice: typeof p.soldPrice === 'number' ? p.soldPrice : 0,
    };
  });
}

export function OfficialSquadCardModal({
  team,
  snapshot,
  canEdit,
  onSaveSquadUpdates,
  onClose,
}: OfficialSquadCardModalProps) {
  const squad = useMemo(
    () => getTeamSquad(team.id, snapshot.players),
    [team.id, snapshot.players],
  );
  const currency = snapshot.settings.currencySymbol;

  const [drafts, setDrafts] = useState<SquadPlayerDraft[]>(() => buildDrafts(squad, team.id, canEdit));
  const [isEditing, setIsEditing] = useState(false);
  const [capturingClean, setCapturingClean] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [resolvedImages, setResolvedImages] = useState<Record<string, string>>({});

  const cardRef = useRef<HTMLDivElement | null>(null);

  // Sync drafts if squad changes externally while not actively editing
  useEffect(() => {
    if (!isEditing) {
      setDrafts(buildDrafts(squad, team.id, canEdit));
    }
  }, [squad, team.id, canEdit, isEditing]);

  // Pre-inline team logo and player photos as Base64 Data URLs so PNG export is never blank
  useEffect(() => {
    let active = true;
    const sources: Array<[string, string | undefined]> = [
      [`team:${team.id}`, team.logo],
      ...squad.map((p): [string, string | undefined] => [`plr:${p.id}`, p.photo]),
    ];

    void Promise.all(
      sources.map(async ([key, src]) => {
        const dataUrl = await resolveImageToDataUrl(src);
        return [key, dataUrl] as const;
      }),
    ).then((entries) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [key, dataUrl] of entries) {
        if (dataUrl) map[key] = dataUrl;
      }
      setResolvedImages(map);
    });

    return () => {
      active = false;
    };
  }, [team.id, team.logo, squad]);

  const purseSpent = useMemo(
    () => drafts.reduce((sum, p) => sum + (Number.isFinite(p.soldPrice) ? Math.max(0, p.soldPrice) : 0), 0),
    [drafts],
  );
  const remainingPurse = Math.max(0, team.purseTotal - purseSpent);

  const updateDraft = <K extends keyof SquadPlayerDraft>(
    playerId: string,
    field: K,
    value: SquadPlayerDraft[K],
  ) => {
    setDrafts((prev) =>
      prev.map((item) => (item.id === playerId ? { ...item, [field]: value } : item)),
    );
  };

  const persistLocalOverrides = (rows: SquadPlayerDraft[]) => {
    try {
      const raw = localStorage.getItem(LOCAL_OVERRIDES_KEY);
      const parsed = raw
        ? (JSON.parse(raw) as Record<string, Record<string, Partial<SquadPlayerDraft>>>)
        : {};
      const teamMap: Record<string, Partial<SquadPlayerDraft>> = {};
      for (const r of rows) {
        teamMap[r.id] = {
          name: r.name,
          batch: r.batch,
          category: r.category,
          playingStyle: r.playingStyle,
          jerseyNumber: r.jerseyNumber,
          jerseySize: r.jerseySize,
          soldPrice: r.soldPrice,
        };
      }
      parsed[team.id] = teamMap;
      localStorage.setItem(LOCAL_OVERRIDES_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleSaveChanges = async () => {
    if (!canEdit || !onSaveSquadUpdates || drafts.length === 0) return;
    setIsSaving(true);
    setStatusNotice(null);
    try {
      persistLocalOverrides(drafts);
      const ok = await onSaveSquadUpdates(
        team.name,
        drafts.map((d) => ({
          id: d.id,
          name: d.name.trim() || 'Player',
          batch: d.batch.trim() || 'General',
          category: d.category.trim() || 'All-Rounder',
          playingStyle: d.playingStyle.trim(),
          jerseyNumber: d.jerseyNumber.trim(),
          jerseySize: d.jerseySize.trim(),
          soldPrice: Math.max(0, Math.round(Number(d.soldPrice) || 0)),
        })),
      );
      if (ok) {
        setIsEditing(false);
        setStatusNotice('Squad card changes saved & team purse recalculated.');
        window.setTimeout(() => setStatusNotice(null), 3200);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadOfficialPng = async () => {
    if (!cardRef.current || isDownloading) return;
    setIsDownloading(true);
    setStatusNotice(null);
    const wasEditing = isEditing;
    try {
      if (wasEditing) {
        setCapturingClean(true);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      }
      const filename = `${slugifyFilename(team.shortCode)}-${slugifyFilename(team.name)}-official-squad-card.png`;
      await exportSquadCardDomToPng(cardRef.current, filename);
      setStatusNotice('High-resolution Official Squad Card (.PNG) downloaded.');
      window.setTimeout(() => setStatusNotice(null), 3200);
    } catch {
      setStatusNotice('PNG export encountered an issue—check image availability and try again.');
    } finally {
      if (wasEditing) {
        setCapturingClean(false);
      }
      setIsDownloading(false);
    }
  };

  const showEditInputs = isEditing && !capturingClean;
  const teamLogoSrc = resolvedImages[`team:${team.id}`] || team.logo || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${team.name} Official Squad Card`}
    >
      <div className="w-full max-w-5xl bg-[#0D111A] border border-white/15 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Action Bar */}
        <div className="px-5 py-4 bg-[#111622] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-display font-bold text-white truncate">
              Official Squad Card · {team.name}
            </h2>
            <p className="text-xs text-slate-400">
              Preview, fine-tune player jersey/style/price details, and export at 2× print resolution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEdit && drafts.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing((v) => !v)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isEditing
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                      : 'border-white/15 hover:border-white/30 text-slate-200 hover:text-white'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isEditing ? 'Done Editing' : 'Edit Squad Card'}</span>
                </button>

                {isEditing && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDrafts(buildDrafts(squad, team.id, canEdit));
                        setIsEditing(false);
                      }}
                      className="px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Discard</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveChanges()}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </>
                )}
              </>
            )}

            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void handleDownloadOfficialPng()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <ImageDown className="w-4 h-4" />
              <span>{isDownloading ? 'Exporting 2x PNG...' : 'Download Official PNG'}</span>
            </button>

            <button
              type="button"
              aria-label="Close squad card preview"
              onClick={onClose}
              className="p-2 rounded-lg border border-white/15 hover:border-white/30 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="mx-5 mt-4 px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Exportable High-Contrast Official Squad Card Surface */}
        <div className="p-4 sm:p-6 overflow-x-auto">
          <div
            ref={cardRef}
            className="min-w-[780px] bg-[#090C12] rounded-2xl overflow-hidden border border-white/15"
          >
            {/* Team Color Top Rule */}
            <div className="h-2.5 w-full" style={{ backgroundColor: team.color || '#EAB308' }} />

            <div className="p-6 sm:p-8 bg-[#111622] space-y-6">
              {/* Squad Card Header: Team Logo + Tournament & Team Name */}
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-5 min-w-0">
                  {teamLogoSrc ? (
                    <div
                      className="w-20 h-20 rounded-2xl overflow-hidden bg-[#090C12] border-2 shrink-0 flex items-center justify-center shadow-lg"
                      style={{ borderColor: team.color || '#EAB308' }}
                    >
                      <img
                        src={teamLogoSrc}
                        alt={team.name}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-20 h-20 rounded-2xl flex items-center justify-center font-mono font-extrabold text-2xl text-slate-950 shrink-0 shadow-lg"
                      style={{ backgroundColor: team.color || '#EAB308' }}
                    >
                      {team.shortCode}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-amber-400 tracking-wide">
                      {snapshot.settings.tournamentName} · Official Squad Card
                    </p>
                    <h3 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white truncate">
                      {team.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 font-mono">
                      Franchise Code: {team.shortCode} · Total Purse:{' '}
                      {formatCurrency(team.purseTotal, currency)}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3 Financial Summary Header Cards (Live-recalculated during editing) */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Purse Spent
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-amber-400 tabular-nums">
                    {formatCurrency(purseSpent, currency)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Remaining Purse
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-emerald-400 tabular-nums">
                    {formatCurrency(remainingPurse, currency)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Final Squad
                  </p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-mono font-bold text-white tabular-nums">
                    {drafts.length} / {team.maxSquadSize}
                  </p>
                </div>
              </div>

              {/* Full Player Details Table */}
              <div className="rounded-xl bg-[#090C12] border border-white/10 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="py-3.5 px-4 w-12">#</th>
                      <th className="py-3.5 px-4">Player</th>
                      <th className="py-3.5 px-4 w-36">Jersey</th>
                      <th className="py-3.5 px-4">Category / Style</th>
                      <th className="py-3.5 px-4 text-right w-40">Sold Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {drafts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                          No players acquired yet for {team.name}.
                        </td>
                      </tr>
                    ) : (
                      drafts.map((player, idx) => {
                        const photoSrc = resolvedImages[`plr:${player.id}`] || player.photo || '';
                        return (
                          <tr
                            key={player.id}
                            className={idx % 2 === 0 ? 'bg-white/[0.015]' : 'bg-transparent'}
                          >
                            {/* # */}
                            <td className="py-3 px-4 font-mono text-xs font-bold text-slate-400 tabular-nums align-middle">
                              {String(idx + 1).padStart(2, '0')}
                            </td>

                            {/* Player (Circular Avatar Photo + Full Name) */}
                            <td className="py-3 px-4 align-middle">
                              <div className="flex items-center gap-3 min-w-0">
                                {photoSrc ? (
                                  <img
                                    src={photoSrc}
                                    alt={player.name}
                                    crossOrigin="anonymous"
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0 bg-slate-800"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center text-xs font-bold text-slate-200 shrink-0">
                                    {getInitials(player.name)}
                                  </div>
                                )}

                                {showEditInputs ? (
                                  <input
                                    type="text"
                                    aria-label={`Name for player ${idx + 1}`}
                                    value={player.name}
                                    onChange={(e) => updateDraft(player.id, 'name', e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-lg bg-[#111622] border border-white/20 text-sm font-medium text-white focus:outline-none focus:border-amber-400"
                                  />
                                ) : (
                                  <span className="font-semibold text-white truncate">
                                    {player.name}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Jersey (#Number & Size) */}
                            <td className="py-3 px-4 align-middle">
                              {showEditInputs ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    placeholder="#45"
                                    aria-label={`Jersey number for ${player.name}`}
                                    value={player.jerseyNumber}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'jerseyNumber', e.target.value)
                                    }
                                    className="w-16 h-9 px-2 rounded-lg bg-[#111622] border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                  />
                                  <select
                                    aria-label={`Jersey size for ${player.name}`}
                                    value={player.jerseySize}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'jerseySize', e.target.value)
                                    }
                                    className="w-16 h-9 px-1.5 rounded-lg bg-[#111622] border border-white/20 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                  >
                                    {JERSEY_SIZES.map((sz) => (
                                      <option key={sz || 'none'} value={sz}>
                                        {sz || 'Size'}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className="font-mono text-xs text-slate-200 tabular-nums">
                                  {player.jerseyNumber ? `#${player.jerseyNumber}` : '—'}
                                  {player.jerseySize ? ` · ${player.jerseySize}` : ''}
                                </span>
                              )}
                            </td>

                            {/* Category / Style */}
                            <td className="py-3 px-4 align-middle">
                              {showEditInputs ? (
                                <div className="space-y-1.5">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="text"
                                      placeholder="Batch"
                                      aria-label={`Batch for ${player.name}`}
                                      value={player.batch}
                                      onChange={(e) =>
                                        updateDraft(player.id, 'batch', e.target.value)
                                      }
                                      className="h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-white focus:outline-none focus:border-amber-400"
                                    />
                                    <input
                                      type="text"
                                      list="zbsm-card-categories"
                                      placeholder="Category"
                                      aria-label={`Category for ${player.name}`}
                                      value={player.category}
                                      onChange={(e) =>
                                        updateDraft(player.id, 'category', e.target.value)
                                      }
                                      className="h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-white focus:outline-none focus:border-amber-400"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Playing style (e.g. Right-hand aggressive opener)"
                                    aria-label={`Playing style for ${player.name}`}
                                    value={player.playingStyle}
                                    onChange={(e) =>
                                      updateDraft(player.id, 'playingStyle', e.target.value)
                                    }
                                    className="w-full h-8 px-2 rounded-md bg-[#111622] border border-white/20 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                              ) : (
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-medium text-slate-200">
                                    {player.batch} · {player.category}
                                  </p>
                                  {player.playingStyle && (
                                    <p className="text-xs text-slate-400 truncate mt-0.5">
                                      {player.playingStyle}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Sold Price */}
                            <td className="py-3 px-4 text-right align-middle">
                              {showEditInputs ? (
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`Sold price for ${player.name}`}
                                  value={player.soldPrice}
                                  onChange={(e) =>
                                    updateDraft(
                                      player.id,
                                      'soldPrice',
                                      Math.max(0, Number(e.target.value) || 0),
                                    )
                                  }
                                  className="w-28 h-9 px-2.5 rounded-lg bg-[#111622] border border-white/20 text-right text-sm font-mono font-bold text-emerald-400 tabular-nums focus:outline-none focus:border-amber-400"
                                />
                              ) : (
                                <span className="font-mono text-sm sm:text-base font-bold text-emerald-400 tabular-nums">
                                  {formatCurrency(player.soldPrice, currency)}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                <datalist id="zbsm-card-categories">
                  {CATEGORY_SUGGESTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>
                  Generated {new Date().toLocaleDateString()} · Ready for Match Fixture Import
                </span>
                <span className="font-mono font-semibold text-slate-400">{team.shortCode}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

## FILE: `src/components/PlayerAvatar.tsx` (50 lines)

```tsx
import { useState } from 'react';

interface PlayerAvatarProps {
  name: string;
  photo?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-14 h-14 text-sm',
  lg: 'w-28 h-28 text-2xl',
  xl: 'w-56 h-56 lg:w-72 lg:h-72 text-5xl',
};

export function PlayerAvatar({ name, photo, size = 'md', className = '' }: PlayerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(photo && photo.trim() && failedSrc !== photo);

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-slate-900 border border-white/10 shrink-0 flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={photo}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(photo || null)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-slate-300 select-none">
          <span className="font-display font-bold tracking-tight">{getInitials(name)}</span>
        </div>
      )}
    </div>
  );
}
```

## FILE: `src/components/PlayerCardDownloadPanel.tsx` (522 lines)

```tsx
import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  IdCard,
  ImagePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatCurrency, type AuctionSettings, type PlayerProfile } from '../types/auction';
import {
  formatCardPlayerId,
  formatCardRole,
  resolveLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { PlayerAvatar } from './PlayerAvatar';
import {
  downloadPlayerProfileCardPng,
  PlayerProfileCard,
} from './PlayerProfileCard';

interface PlayerCardDownloadPanelProps {
  settings: AuctionSettings;
  players: PlayerProfile[];
  onGoToRoster: () => void;
}

const ROLE_OPTIONS = ['ALLROUNDER', 'BATSMAN', 'BOWLER', 'WICKETKEEPER'] as const;

export function PlayerCardDownloadPanel({
  settings,
  players,
  onGoToRoster,
}: PlayerCardDownloadPanelProps) {
  const branding = resolveLeagueBranding(settings, null);
  const currency = settings.currencySymbol || '৳';

  const [mode, setMode] = useState<'approved' | 'custom'>('approved');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  // Modal quick overrides for the selected approved player
  const [modalRole, setModalRole] = useState('ALLROUNDER');
  const [modalPlayerId, setModalPlayerId] = useState('#ZBSM01');
  const [modalBasePrice, setModalBasePrice] = useState('');
  const modalCardRef = useRef<HTMLDivElement | null>(null);

  // Custom Card Generator form state
  const [customLeagueName, setCustomLeagueName] = useState(branding.leagueName);
  const [customLeagueLogo, setCustomLeagueLogo] = useState(branding.leagueLogo);
  const [customPhoto, setCustomPhoto] = useState('');
  const [customName, setCustomName] = useState('MOBAROK AKONDO');
  const [customRole, setCustomRole] = useState<string>('ALLROUNDER');
  const [customId, setCustomId] = useState('#ZBSM24');
  const [customPrice, setCustomPrice] = useState(`${currency}5,000`);
  const customCardRef = useRef<HTMLDivElement | null>(null);

  const pendingCount = useMemo(
    () => players.filter((p) => p.status === 'pool').length,
    [players],
  );

  const approvedPlayers = useMemo(
    () => players.filter((p) => p.status !== 'pool'),
    [players],
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return approvedPlayers;
    return approvedPlayers.filter((p, idx) => {
      const idLabel = formatCardPlayerId(p, idx).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        formatCardRole(p.category).toLowerCase().includes(q) ||
        idLabel.includes(q)
      );
    });
  }, [approvedPlayers, searchQuery]);

  const openPlayerModal = (player: PlayerProfile, index: number) => {
    setSelectedPlayer(player);
    setModalRole(formatCardRole(player.category));
    setModalPlayerId(formatCardPlayerId(player, index));
    setModalBasePrice(formatCurrency(player.basePrice, currency));
    setDownloadMsg(null);
    setDownloadErr(null);
  };

  const handleDownloadFromRef = async (refEl: HTMLElement | null, name: string) => {
    if (!refEl || downloading) return;
    setDownloading(true);
    setDownloadMsg(null);
    setDownloadErr(null);
    try {
      const filename = await downloadPlayerProfileCardPng(refEl, name);
      setDownloadMsg(`Downloaded ${filename} (960 × 1200 high-resolution PNG).`);
    } catch (err) {
      setDownloadErr(
        err instanceof Error ? err.message : 'Unable to export PNG card. Please try again.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleCustomImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxDim: number,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDownloadErr(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, maxDim, 0.88);
      setter(dataUrl);
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Could not read image.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <IdCard className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-display font-bold text-white">
              Player Card Download &amp; Generator
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {approvedPlayers.length} approved player{approvedPlayers.length === 1 ? '' : 's'} ready
              for one-click poster export.
              {pendingCount > 0 && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={onGoToRoster}
                    className="text-amber-400 hover:text-amber-300 underline font-semibold"
                  >
                    {pendingCount} pending approval
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#090C12] border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('approved')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'approved'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Approved Players ({approvedPlayers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomLeagueName(branding.leagueName);
              setCustomLeagueLogo(branding.leagueLogo);
              setDownloadMsg(null);
              setDownloadErr(null);
              setMode('custom');
            }}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'custom'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Custom Generator
          </button>
        </div>
      </div>

      {mode === 'approved' ? (
        <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search approved players by name, role, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <p className="text-xs text-slate-400">
              Click any player to preview and download their poster PNG
            </p>
          </div>

          {filteredPlayers.length === 0 ? (
            <div className="py-12 text-center space-y-3 border border-dashed border-white/10 rounded-xl">
              <p className="text-sm text-slate-300 font-semibold">
                {approvedPlayers.length === 0
                  ? 'No approved players yet.'
                  : 'No approved players match your search.'}
              </p>
              {approvedPlayers.length === 0 && (
                <button
                  type="button"
                  onClick={onGoToRoster}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs"
                >
                  Approve Pending Players in Roster
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredPlayers.map((player, idx) => {
                const playerIdLabel = formatCardPlayerId(player, idx);
                const roleLabel = formatCardRole(player.category);
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => openPlayerModal(player, idx)}
                    className="group p-4 rounded-xl bg-[#090C12] border border-white/10 hover:border-sky-400/60 text-left flex items-center gap-3.5 transition-all"
                  >
                    <PlayerAvatar name={player.name} photo={player.photo} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate group-hover:text-sky-300 transition-colors">
                        {player.name}
                      </p>
                      <p className="text-xs text-sky-400 font-medium truncate mt-0.5">
                        {roleLabel}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 mt-1">
                        {playerIdLabel} · {formatCurrency(player.basePrice, currency)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Standalone Custom Card Generator (exact PDF form + preview) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-white/10">
              <SlidersHorizontal className="w-4 h-4 text-sky-400" />
              <h3 className="text-base font-display font-bold text-white">
                Player Profile Card Form
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                League Name
              </label>
              <input
                type="text"
                value={customLeagueName}
                onChange={(e) => setCustomLeagueName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="px-3 py-2.5 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                <span>{customLeagueLogo ? 'Change Logo' : 'League Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCustomImage(e, setCustomLeagueLogo, 320)}
                  className="hidden"
                />
              </label>
              <label className="px-3 py-2.5 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>{customPhoto ? 'Change Photo' : 'Player Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCustomImage(e, setCustomPhoto, 480)}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Player Name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Role / Style
              </label>
              <select
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Player ID
                </label>
                <input
                  type="text"
                  value={customId}
                  onChange={(e) => setCustomId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Base Price
                </label>
                <input
                  type="text"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {downloadMsg && (
              <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{downloadMsg}</span>
              </p>
            )}
            {downloadErr && <p className="text-xs text-red-300">{downloadErr}</p>}

            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadFromRef(customCardRef.current, customName)}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-opacity"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Exporting PNG...' : 'Download Card as PNG'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6 flex flex-col items-center gap-3">
            <div className="w-full flex justify-center overflow-hidden">
              <div className="origin-top scale-[0.64] sm:scale-[0.82] xl:scale-[0.95] -mb-[216px] sm:-mb-[108px] xl:-mb-[30px]">
                <PlayerProfileCard
                  ref={customCardRef}
                  leagueName={customLeagueName}
                  leagueLogo={customLeagueLogo}
                  cardHeaderTitle={branding.cardHeaderTitle}
                  stampText={branding.cardStampText}
                  playerPhoto={customPhoto}
                  playerName={customName}
                  roleLabel={customRole}
                  playerIdLabel={customId}
                  basePriceLabel={customPrice}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Card Preview Modal for Any Approved Player */}
      {selectedPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedPlayer(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#111622] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  {selectedPlayer.name} — Profile Card
                </h3>
                <p className="text-xs text-slate-400">
                  Synced with global League Branding · High-resolution PNG export (960 × 1200)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Close card preview"
                className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Role Label
                </label>
                <input
                  type="text"
                  value={modalRole}
                  onChange={(e) => setModalRole(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs uppercase text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Player ID
                </label>
                <input
                  type="text"
                  value={modalPlayerId}
                  onChange={(e) => setModalPlayerId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono uppercase text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Base Price
                </label>
                <input
                  type="text"
                  value={modalBasePrice}
                  onChange={(e) => setModalBasePrice(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="w-full flex justify-center overflow-hidden py-1">
              <div className="origin-top scale-[0.58] sm:scale-[0.76] -mb-[252px] sm:-mb-[144px]">
                <PlayerProfileCard
                  ref={modalCardRef}
                  leagueName={branding.leagueName}
                  leagueLogo={branding.leagueLogo}
                  cardHeaderTitle={branding.cardHeaderTitle}
                  stampText={branding.cardStampText}
                  playerPhoto={selectedPlayer.photo}
                  playerName={selectedPlayer.name}
                  roleLabel={modalRole}
                  playerIdLabel={modalPlayerId}
                  basePriceLabel={modalBasePrice}
                />
              </div>
            </div>

            {downloadMsg && (
              <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{downloadMsg}</span>
              </div>
            )}
            {downloadErr && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
              >
                {downloadErr}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                className="px-4 py-2.5 rounded-lg border border-white/15 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() =>
                  void handleDownloadFromRef(modalCardRef.current, selectedPlayer.name)
                }
                className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-opacity"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Exporting PNG...' : 'Download PNG'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

## FILE: `src/components/PlayerImporterPanel.tsx` (324 lines)

```tsx
import { useRef, useState } from 'react';
import { AlertTriangle, Check, Download, FileSpreadsheet, FileUp, Trash2 } from 'lucide-react';
import {
  parseRegistrationPayload,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
  type ImportedPlayerDraft,
} from '../utils/playerImporter';
import { PlayerAvatar } from './PlayerAvatar';
import { formatCurrency } from '../types/auction';

interface PlayerImporterPanelProps {
  currencySymbol: string;
  onImport: (players: ImportedPlayerDraft[], mode: 'merge' | 'replace') => Promise<boolean>;
}

export function PlayerImporterPanel({ currencySymbol, onImport }: PlayerImporterPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [draftPlayers, setDraftPlayers] = useState<ImportedPlayerDraft[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const runParse = (content: string, hintName?: string) => {
    setParseError(null);
    setImportSuccess(null);
    try {
      const result = parseRegistrationPayload(content, hintName);
      setDraftPlayers(result.players);
      setWarnings(result.warnings);
    } catch (err) {
      setDraftPlayers(null);
      setWarnings([]);
      setParseError(err instanceof Error ? err.message : 'Unable to parse input.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setRawText(text);
    runParse(text, file.name);
    e.target.value = '';
  };

  const handleDownloadTemplate = (kind: 'json' | 'csv') => {
    const content = kind === 'json' ? SAMPLE_JSON_TEMPLATE : SAMPLE_CSV_TEMPLATE;
    const mime = kind === 'json' ? 'application/json' : 'text/csv;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zbsm_players_template.${kind}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    if (!draftPlayers || draftPlayers.length === 0) return;
    setIsSubmitting(true);
    const ok = await onImport(draftPlayers, importMode);
    setIsSubmitting(false);
    if (ok) {
      setImportSuccess(
        `Successfully ${importMode === 'replace' ? 'replaced roster with' : 'merged'} ${draftPlayers.length} player(s).`,
      );
      setDraftPlayers(null);
      setWarnings([]);
      setRawText('');
      setFileName(undefined);
    }
  };

  return (
    <div className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h3 className="text-lg font-display font-bold text-white">
            JSON / CSV Registration Importer
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Load player profiles exported from your external registration form (supports name,
            photo URL, batch, category, base price, jersey, and notes).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFileName('sample.json');
              setRawText(SAMPLE_JSON_TEMPLATE);
              runParse(SAMPLE_JSON_TEMPLATE, 'sample.json');
            }}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors"
          >
            Load Sample JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setFileName('sample.csv');
              setRawText(SAMPLE_CSV_TEMPLATE);
              runParse(SAMPLE_CSV_TEMPLATE, 'sample.csv');
            }}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-amber-400/50 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors"
          >
            Load Sample CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadTemplate('csv')}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Template</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadTemplate('json')}
            className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON Template</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload + Paste Zone */}
        <div className="lg:col-span-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,text/csv,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-6 px-4 rounded-xl border border-dashed border-white/20 hover:border-amber-400/60 bg-[#090C12] flex flex-col items-center justify-center gap-2 text-center transition-colors"
          >
            <FileUp className="w-6 h-6 text-amber-400" />
            <span className="text-sm font-semibold text-white">
              {fileName ? `Selected: ${fileName}` : 'Upload .JSON or .CSV file'}
            </span>
            <span className="text-xs text-slate-400">
              Auto-maps columns: name, photo, batch, category, basePrice
            </span>
          </button>

          <div>
            <label
              htmlFor="raw-import-textarea"
              className="block text-xs font-medium text-slate-300 mb-2"
            >
              Or Paste Raw JSON / CSV Data
            </label>
            <textarea
              id="raw-import-textarea"
              rows={7}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setImportSuccess(null);
              }}
              placeholder={'name,photo,batch,category,basePrice\nTanvir Hasan,https://...,Batch 18,Batsman,3000'}
              className="w-full p-3 rounded-lg bg-[#090C12] border border-white/15 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={() => runParse(rawText, fileName)}
              className="flex-1 h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <span>Parse &amp; Preview</span>
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setFileName(undefined);
                  setDraftPlayers(null);
                  setWarnings([]);
                  setParseError(null);
                }}
                aria-label="Clear import input"
                className="h-10 px-3 rounded-lg border border-white/15 text-slate-400 hover:text-white hover:border-white/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {parseError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
            >
              {parseError}
            </div>
          )}

          {importSuccess && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{importSuccess}</span>
            </div>
          )}
        </div>

        {/* Parsed Preview Table */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#090C12] border border-white/10 rounded-xl p-4">
          {!draftPlayers ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <FileSpreadsheet className="w-8 h-8 text-slate-600 mb-3" />
              <p className="text-sm font-medium text-slate-300">No Import Preview Loaded</p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm">
                Upload a CSV/JSON file or click Load Sample JSON/CSV to inspect validated player
                profiles before syncing to the live auction pool.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-white">
                  Validated Preview · <span className="font-mono text-amber-400">{draftPlayers.length}</span>{' '}
                  Players Ready
                </p>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111622] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      importMode === 'merge'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Merge New
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      importMode === 'replace'
                        ? 'bg-red-500 text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Replace Roster
                  </button>
                </div>
              </div>

              {warnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{warnings.length} Mapping Note(s)</span>
                  </div>
                  <p className="text-amber-200/80">{warnings.slice(0, 3).join(' ')}</p>
                </div>
              )}

              <div className="max-h-72 overflow-y-auto border border-white/10 rounded-lg divide-y divide-white/10">
                {draftPlayers.map((p, i) => (
                  <div key={`${p.name}-${i}`} className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{p.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {p.batch} · {p.category}
                          {p.jerseyNumber ? ` · #${p.jerseyNumber}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-mono font-semibold text-amber-400 shrink-0 tabular-nums">
                      {formatCurrency(p.basePrice, currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-400">
                  {importMode === 'replace'
                    ? 'Replace clears current players and resets active stage.'
                    : 'Merge adds non-duplicate players to existing pool.'}
                </p>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmImport}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap transition-colors shrink-0"
                >
                  {isSubmitting ? 'Syncing...' : `Confirm Import (${draftPlayers.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

## FILE: `src/components/PlayerProfileCard.tsx` (481 lines)

```tsx
import { forwardRef } from 'react';
import html2canvas from 'html2canvas';

export interface PlayerProfileCardProps {
  leagueName: string;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  stampText?: string;
  playerPhoto?: string;
  playerName: string;
  roleLabel: string;
  playerIdLabel: string;
  basePriceLabel: string;
  /** Optional scale for responsive preview without changing the 480x600 export canvas */
  className?: string;
}

function splitStampLines(raw: string): [string, string] | [string] {
  const clean = (raw || 'PLAYER CONFIRMED').trim().toUpperCase();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return [clean || 'CONFIRMED'];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
}

function initialsFromName(name: string): string {
  const words = (name || 'PL').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] || 'PL').slice(0, 2).toUpperCase();
}

export const PlayerProfileCard = forwardRef<HTMLDivElement, PlayerProfileCardProps>(
  function PlayerProfileCard(
    {
      leagueName,
      leagueLogo,
      cardHeaderTitle,
      stampText,
      playerPhoto,
      playerName,
      roleLabel,
      playerIdLabel,
      basePriceLabel,
      className,
    },
    ref,
  ) {
    const cleanLeague = (leagueName || 'ZBSM ELITE CUP 2026').trim().toUpperCase();
    const cleanHeader = (cardHeaderTitle || 'PLAYER PROFILE').trim().toUpperCase();
    const cleanName = (playerName || 'PLAYER NAME').trim().toUpperCase();
    const cleanRole = (roleLabel || 'ALLROUNDER').trim().toUpperCase();
    const cleanId = (playerIdLabel || '#ZBSM01').trim().toUpperCase();
    const cleanPrice = (basePriceLabel || '৳0').trim().toUpperCase();
    const stampLines = splitStampLines(stampText || 'PLAYER CONFIRMED');

    const leagueFontSize = cleanLeague.length > 26 ? 32 : cleanLeague.length > 20 ? 38 : 44;
    const headerFontSize = cleanHeader.length > 18 ? 40 : 50;
    const nameFontSize = cleanName.length > 20 ? 22 : cleanName.length > 15 ? 25 : 28;
    const valueFontSize =
      Math.max(cleanRole.length, cleanId.length, cleanPrice.length) > 13 ? 17 : 20;

    return (
      <div
        ref={ref}
        className={className}
        style={{
          width: '480px',
          height: '600px',
          position: 'relative',
          overflow: 'hidden',
          background:
            'radial-gradient(circle at 50% 25%, #1d3b75 0%, #0d1f42 45%, #071226 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '22px 24px 24px',
          fontFamily: "'Barlow Condensed', 'Outfit', 'Plus Jakarta Sans', sans-serif",
          boxSizing: 'border-box',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          flexShrink: 0,
        }}
      >
        {/* Subtle brush/grunge diagonal texture overlay */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(-20deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 3px, transparent 3px, transparent 14px)',
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 12% 85%, rgba(82,164,250,0.14) 0%, transparent 40%), radial-gradient(circle at 88% 12%, rgba(82,164,250,0.12) 0%, transparent 38%)',
            pointerEvents: 'none',
          }}
        />

        {/* Top Center League Logo */}
        <div
          style={{
            height: '76px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '8px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {leagueLogo ? (
            <img
              src={leagueLogo}
              alt="League Logo"
              crossOrigin="anonymous"
              style={{
                maxHeight: '74px',
                maxWidth: '150px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          ) : (
            <div
              style={{
                padding: '6px 14px',
                border: '2px solid #58a6f8',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '1.2px',
                color: '#ffffff',
                backgroundColor: 'rgba(13, 31, 66, 0.45)',
              }}
            >
              LEAGUE LOGO
            </div>
          )}
        </div>

        {/* Title Block */}
        <div
          style={{
            fontSize: `${headerFontSize}px`,
            fontWeight: 800,
            lineHeight: 0.96,
            letterSpacing: '1.5px',
            color: '#ffffff',
            textTransform: 'uppercase',
            textAlign: 'center',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {cleanHeader}
        </div>
        <div
          style={{
            fontSize: `${leagueFontSize}px`,
            fontWeight: 800,
            lineHeight: 1.02,
            letterSpacing: '1px',
            color: '#56a8fc',
            textTransform: 'uppercase',
            textAlign: 'center',
            marginBottom: '20px',
            maxWidth: '436px',
            overflowWrap: 'anywhere',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {cleanLeague}
        </div>

        {/* Center Polaroid Photo Frame with -3.5deg Sky-Blue Accent Layer */}
        <div
          style={{
            position: 'relative',
            width: '266px',
            zIndex: 2,
            marginBottom: '18px',
          }}
        >
          {/* Tilted sky-blue accent frame */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-6px',
              bottom: '4px',
              left: '-6px',
              backgroundColor: '#52a4fa',
              borderRadius: '14px',
              transform: 'rotate(-3.5deg)',
              zIndex: 1,
            }}
          />

          {/* Front off-white rounded Polaroid card */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              backgroundColor: '#eef0f2',
              borderRadius: '14px',
              padding: '14px 14px 12px',
              boxShadow: '0 12px 26px rgba(0, 0, 0, 0.35)',
              boxSizing: 'border-box',
            }}
          >
            {/* Outer relative wrapper so circular seal badge overlaps cleanly without clipping */}
            <div style={{ position: 'relative', width: '100%', height: '238px' }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  backgroundColor: '#1a243b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {playerPhoto ? (
                  <img
                    src={playerPhoto}
                    alt={cleanName}
                    crossOrigin="anonymous"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      display: 'block',
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: '72px',
                      fontWeight: 800,
                      color: '#56a8fc',
                      letterSpacing: '2px',
                    }}
                  >
                    {initialsFromName(cleanName)}
                  </span>
                )}
              </div>

              {/* Translucent circular seal stamp badge */}
              <div
                style={{
                  position: 'absolute',
                  right: '-14px',
                  bottom: '-10px',
                  width: '82px',
                  height: '82px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(15, 31, 66, 0.62)',
                  border: '2px solid rgba(255, 255, 255, 0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  color: 'rgba(255, 255, 255, 0.92)',
                  fontSize: '11px',
                  fontWeight: 700,
                  lineHeight: 1.05,
                  transform: 'rotate(-16deg)',
                  letterSpacing: '0.6px',
                  pointerEvents: 'none',
                  padding: '4px',
                  boxSizing: 'border-box',
                }}
              >
                {stampLines.map((line, idx) => (
                  <span key={idx}>{line}</span>
                ))}
              </div>
            </div>

            <div
              style={{
                textAlign: 'center',
                fontSize: `${nameFontSize}px`,
                fontWeight: 800,
                color: '#0e1b33',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                marginTop: '10px',
                lineHeight: 1.05,
                overflowWrap: 'anywhere',
              }}
            >
              {cleanName}
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Info Row */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '8px',
            marginTop: 'auto',
            padding: '0 4px',
            boxSizing: 'border-box',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              ROLE
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanRole}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              PLAYER ID
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanId}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 0 }}>
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: '#56a8fc',
                textTransform: 'uppercase',
                borderBottom: '1.5px solid #56a8fc',
                paddingBottom: '1px',
                marginBottom: '3px',
                letterSpacing: '0.6px',
                whiteSpace: 'nowrap',
              }}
            >
              BASE PRICE
            </span>
            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap',
              }}
            >
              {cleanPrice}
            </span>
          </div>
        </div>
      </div>
    );
  },
);

export async function downloadPlayerProfileCardPng(
  cardEl: HTMLElement,
  playerName: string,
): Promise<string> {
  // Ensure fonts and all visible images finish loading before html2canvas capture
  try {
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      await document.fonts.ready;
    }
  } catch {
    // Continue gracefully if fonts API is unavailable
  }

  const imgs = Array.from(cardEl.querySelectorAll('img')).filter((img) => Boolean(img.src));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 4000);
      });
    }),
  );

  // Clone offscreen at unscaled 480x600 so mobile preview scaling never shrinks the exported PNG
  const clone = cardEl.cloneNode(true) as HTMLElement;
  clone.style.transform = 'none';
  clone.style.position = 'fixed';
  clone.style.left = '-9999px';
  clone.style.top = '0';
  clone.style.zIndex = '-1';
  document.body.appendChild(clone);

  try {
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
      logging: false,
      width: 480,
      height: 600,
    });
    const safeName =
      (playerName || 'Player')
        .trim()
        .replace(/[^a-zA-Z0-9\s_-]/g, '')
        .replace(/\s+/g, '_') || 'Player';
    const filename = `${safeName}_profile_card.png`;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    return filename;
  } finally {
    clone.remove();
  }
}
```

## FILE: `src/components/PostAuctionExportPanel.tsx` (438 lines)

```tsx
import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  ImageDown,
  Trophy,
} from 'lucide-react';
import { formatCurrency, type AuctionSnapshot } from '../types/auction';
import {
  buildFixtureExportPayload,
  buildTeamsRostersCsv,
  buildTeamsSummaryCsv,
  downloadTeamSquadCardPng,
  getTeamSquad,
  slugifyFilename,
  triggerTextDownload,
} from '../utils/auctionExporter';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';
import { ThreeDotMenu } from './ThreeDotMenu';

interface PostAuctionExportPanelProps {
  snapshot: AuctionSnapshot;
  onAction?: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}

export function PostAuctionExportPanel({ snapshot, onAction }: PostAuctionExportPanelProps) {
  const [copiedJson, setCopiedJson] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [downloadingAllCards, setDownloadingAllCards] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [selectedCardTeamId, setSelectedCardTeamId] = useState<string | null>(null);

  const { settings, teams, players } = snapshot;
  const currency = settings.currencySymbol;

  const fixturePayload = useMemo(() => buildFixtureExportPayload(snapshot), [snapshot]);
  const prettyJson = useMemo(() => JSON.stringify(fixturePayload, null, 2), [fixturePayload]);

  const baseSlug = slugifyFilename(settings.tournamentName);

  const flashNotice = (msg: string) => {
    setExportNotice(msg);
    window.setTimeout(() => setExportNotice(null), 3500);
  };

  const handleDownloadJson = () => {
    triggerTextDownload(
      `${baseSlug}-fixture-export.json`,
      prettyJson,
      'application/json;charset=utf-8',
    );
    flashNotice('Fixture-ready JSON exported with all teams, squads, and budgets.');
  };

  const handleDownloadRosterCsv = () => {
    const csv = buildTeamsRostersCsv(snapshot);
    triggerTextDownload(`${baseSlug}-final-rosters.csv`, csv, 'text/csv;charset=utf-8');
    flashNotice('Full team rosters & prices CSV downloaded.');
  };

  const handleDownloadSummaryCsv = () => {
    const csv = buildTeamsSummaryCsv(snapshot);
    triggerTextDownload(`${baseSlug}-team-budgets.csv`, csv, 'text/csv;charset=utf-8');
    flashNotice('Team budget summary CSV downloaded.');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(prettyJson);
      setCopiedJson(true);
      flashNotice('Fixture JSON copied to clipboard.');
      window.setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      flashNotice('Clipboard unavailable—use Download Fixture JSON instead.');
    }
  };

  const handleDownloadAllCards = async () => {
    if (downloadingAllCards) return;
    setDownloadingAllCards(true);
    try {
      for (const team of teams) {
        await downloadTeamSquadCardPng(team, snapshot);
        await new Promise((resolve) => window.setTimeout(resolve, 180));
      }
      flashNotice(`Downloaded ${teams.length} team squad cards (.png).`);
    } finally {
      setDownloadingAllCards(false);
    }
  };

  const handleCopyTeamRoster = async (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    const squad = getTeamSquad(team.id, players);
    const lines = [
      `${team.name} (${team.shortCode}) — ${squad.length}/${team.maxSquadSize} Players`,
      `Remaining Purse: ${formatCurrency(team.purseRemaining, currency)}`,
      ...squad.map(
        (p, idx) =>
          `${idx + 1}. ${p.name} (${p.batch} · ${p.playingStyle || p.category}) — ${formatCurrency(p.soldPrice || 0, currency)}`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      flashNotice(`Copied ${team.name} squad roster to clipboard.`);
    } catch {
      flashNotice('Clipboard unavailable—open Official Squad Card to download PNG.');
    }
  };

  const { tournament } = fixturePayload;
  const auctionComplete = tournament.availablePlayers === 0 && tournament.soldPlayers > 0;

  return (
    <div className="space-y-6">
      {/* Top Export Command Bar & Auction Completion KPIs */}
      <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="text-xl font-display font-bold text-white">
                Post-Auction Summary &amp; Fixture Export
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {auctionComplete
                ? 'All queued players resolved. Finalized squads and budgets are ready for the Match Fixture app.'
                : `${tournament.availablePlayers} player(s) still available in pool — you can preview or export current squads anytime.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Fixture JSON</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadRosterCsv}
              className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Rosters CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSummaryCsv}
              className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-slate-200 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-400" />
              <span>Budget Summary CSV</span>
            </button>
            <button
              type="button"
              disabled={downloadingAllCards}
              onClick={handleDownloadAllCards}
              className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-amber-400/50 text-slate-200 hover:text-white disabled:opacity-50 font-semibold text-xs flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <ImageDown className="w-4 h-4 text-amber-400" />
              <span>{downloadingAllCards ? 'Generating...' : 'All Squad Cards (.PNG)'}</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
            {exportNotice}
          </div>
        )}

        {/* Tournament Totals Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Finalized Teams</p>
            <p className="mt-1 text-2xl font-mono font-bold text-white tabular-nums">
              {tournament.totalTeams}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Ready for fixtures</p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Players Signed</p>
            <p className="mt-1 text-2xl font-mono font-bold text-emerald-400 tabular-nums">
              {tournament.soldPlayers} / {tournament.totalPlayers}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {tournament.unsoldPlayers} unsold · {tournament.availablePlayers} remaining
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Total Purse Spent</p>
            <p className="mt-1 text-2xl font-mono font-bold text-amber-400 tabular-nums">
              {formatCurrency(tournament.totalPurseSpent, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              of {formatCurrency(tournament.totalPursePool, currency)} pool
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
            <p className="text-xs text-slate-400">Unspent Remaining</p>
            <p className="mt-1 text-2xl font-mono font-bold text-white tabular-nums">
              {formatCurrency(tournament.totalPurseRemaining, currency)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Across all franchises</p>
          </div>
        </div>

        {/* Fixture Schema Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">
            Fixture JSON schema (<span className="font-mono text-slate-300">zbsm-auction-export/v1</span>) excludes private PINs and packages every squad, player metadata, and remaining purse cleanly.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyJson}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              {copiedJson ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Fixture JSON</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowJsonPreview((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{showJsonPreview ? 'Hide JSON Preview' : 'Preview JSON'}</span>
            </button>
          </div>
        </div>

        {showJsonPreview && (
          <pre className="p-4 rounded-xl bg-[#090C12] border border-white/10 text-xs font-mono text-slate-300 max-h-80 overflow-auto leading-relaxed">
            {prettyJson}
          </pre>
        )}
      </section>

      {/* Finalized Team Squad & Budget Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {teams.map((team) => {
          const squad = getTeamSquad(team.id, players);
          const purseSpent = Math.max(0, team.purseTotal - team.purseRemaining);
          const spentRatio =
            team.purseTotal > 0 ? Math.min(100, Math.round((purseSpent / team.purseTotal) * 100)) : 0;

          return (
            <article
              key={team.id}
              className="bg-[#111622] border border-white/10 rounded-xl overflow-hidden flex flex-col"
            >
              {/* Colored top rule */}
              <div className="h-1.5 w-full" style={{ backgroundColor: team.color }} />

              <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TeamBadge team={team} size="md" />
                    <div className="min-w-0">
                      <h3 className="text-lg font-display font-bold text-white truncate">
                        {team.name}
                      </h3>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {squad.length} / {team.maxSquadSize} Players Signed ·{' '}
                        {Math.max(0, team.maxSquadSize - squad.length)} Open
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedCardTeamId(team.id)}
                      className="px-3 py-2 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <ImageDown className="w-3.5 h-3.5 text-amber-400" />
                      <span>Official Squad Card</span>
                    </button>
                    <ThreeDotMenu
                      label={`Squad card options for ${team.name}`}
                      items={[
                        {
                          id: 'preview-edit-card',
                          label: 'Preview & Edit Squad Card',
                          icon: ImageDown,
                          onClick: () => setSelectedCardTeamId(team.id),
                        },
                        {
                          id: 'download-png',
                          label: 'Download PNG Card',
                          icon: Download,
                          onClick: () => void downloadTeamSquadCardPng(team, snapshot),
                        },
                        {
                          id: 'copy-roster',
                          label: 'Copy Squad Roster',
                          icon: Copy,
                          onClick: () => void handleCopyTeamRoster(team.id),
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Budget Spent vs Remaining Summary */}
                <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="block text-slate-400">Spent</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(purseSpent, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Remaining</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-emerald-400 tabular-nums">
                        {formatCurrency(team.purseRemaining, currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-slate-400">Total Purse</span>
                      <span className="mt-0.5 block text-sm sm:text-base font-mono font-bold text-white tabular-nums">
                        {formatCurrency(team.purseTotal, currency)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${spentRatio}%`,
                          backgroundColor: team.color,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                      {spentRatio}% of auction purse utilized
                    </p>
                  </div>
                </div>

                {/* Final Acquired Squad Roster */}
                <div className="space-y-2 flex-1">
                  <p className="text-xs font-medium text-slate-400">Finalized Squad Roster</p>
                  {squad.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 border border-dashed border-white/10 rounded-lg text-center">
                      No players signed for {team.name} yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10 border border-white/10 rounded-xl bg-[#090C12] max-h-72 overflow-y-auto">
                      {squad.map((p, idx) => (
                        <div
                          key={p.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-[11px] font-mono text-slate-500 w-5 shrink-0 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  {p.name}
                                  {p.jerseyNumber ? (
                                    <span className="text-xs text-slate-400 font-mono ml-1.5">
                                      #{p.jerseyNumber}
                                      {p.jerseySize ? ` · ${p.jerseySize}` : ''}
                                    </span>
                                  ) : p.jerseySize ? (
                                    <span className="text-xs text-slate-400 font-mono ml-1.5">
                                      {p.jerseySize}
                                    </span>
                                  ) : null}
                                </p>
                                <p className="text-xs text-slate-400 truncate">
                                  {p.batch} · {p.category}
                                  {p.playingStyle ? ` · ${p.playingStyle}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs sm:text-sm font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                              {formatCurrency(p.soldPrice || 0, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {selectedCardTeamId && (() => {
          const activeTeam = teams.find((t) => t.id === selectedCardTeamId);
          if (!activeTeam) return null;
          return (
            <OfficialSquadCardModal
              team={activeTeam}
              snapshot={snapshot}
              canEdit={Boolean(onAction)}
              onSaveSquadUpdates={
                onAction
                  ? (teamName, updates) =>
                      onAction('players:batch_update_squad', { teamName, updates })
                  : undefined
              }
              onClose={() => setSelectedCardTeamId(null)}
            />
          );
        })()}
      </div>
    );
  }
```

## FILE: `src/components/PublicViewerView.tsx` (430 lines)

```tsx
import { useMemo, useState } from 'react';
import { Box, Eye, LogOut, Maximize2, Search, Trophy, Users } from 'lucide-react';
import { formatCurrency, getTeamSquadCount, type AuctionSnapshot } from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';

interface PublicViewerViewProps {
  snapshot: AuctionSnapshot;
  connectionState: string;
  onLogout: () => void;
}

type ViewerTab = 'live' | 'pool' | 'teams';

export function PublicViewerView({
  snapshot,
  connectionState,
  onLogout,
}: PublicViewerViewProps) {
  const [activeTab, setActiveTab] = useState<ViewerTab>('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');
  const [show3DModal, setShow3DModal] = useState(false);

  const { settings, teams, players, auction } = snapshot;
  const currency = settings.currencySymbol;

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (p.status === 'pool') return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [players, searchQuery, statusFilter]);

  const recentSales = useMemo(
    () => players.filter((p) => p.status === 'sold').slice(-8).reverse(),
    [players],
  );

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#090C12]/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2.5 lg:gap-8">
        <div className="flex items-center gap-2.5 min-w-0 max-w-[195px] sm:max-w-[270px] lg:max-w-none shrink-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-7 h-7 object-contain rounded shrink-0"
            />
          )}
          <span className="text-sm sm:text-base font-display font-bold tracking-tight text-white whitespace-nowrap truncate">
            {settings.tournamentName}
          </span>
        </div>

        <nav
          className="order-3 w-full lg:order-none lg:w-auto lg:flex-1 lg:justify-center border-t border-white/10 pt-2 lg:border-t-0 lg:pt-0 flex items-center gap-5 lg:gap-6 overflow-x-auto"
          aria-label="Viewer Sections"
        >
          {(
            [
              ['live', 'Live Stage'],
              ['pool', 'Player Pool'],
              ['teams', 'Teams & Purses'],
            ] as Array<[ViewerTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`py-1 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabId
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="order-2 lg:order-none flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="px-3 sm:px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Switch Role
          </button>
          <ThreeDotMenu
            label="Spectator view options"
            items={[
              {
                id: 'trophy-3d',
                label: '3D Trophy Showcase',
                icon: Box,
                onClick: () => setShow3DModal(true),
              },
              {
                id: 'fullscreen',
                label: 'Toggle Fullscreen',
                icon: Maximize2,
                onClick: toggleFullscreen,
              },
              {
                id: 'nav-live',
                label: 'Live Stage',
                icon: Eye,
                dividerBefore: true,
                onClick: () => setActiveTab('live'),
              },
              {
                id: 'nav-pool',
                label: 'Player Pool',
                icon: Users,
                onClick: () => setActiveTab('pool'),
              },
              {
                id: 'nav-teams',
                label: 'Teams & Purses',
                icon: Trophy,
                onClick: () => setActiveTab('teams'),
              },
              {
                id: 'logout',
                label: 'Switch Role',
                icon: LogOut,
                dividerBefore: true,
                onClick: onLogout,
              },
            ]}
          />
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
            <span>Read-Only Spectator View</span>
            <span aria-hidden="true">·</span>
            <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
              {connectionState === 'connected' ? 'Live Sync Active' : 'Reconnecting'}
            </span>
          </div>
          <div className="font-mono tabular-nums">
            Total {players.filter((p) => p.status !== 'pool').length} · Sold{' '}
            {players.filter((p) => p.status === 'sold').length} · Available{' '}
            {players.filter((p) => p.status === 'available').length}
          </div>
        </div>

        {activeTab === 'live' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6">
              {!currentPlayer ? (
                <div className="py-14 text-center space-y-2">
                  <p className="text-lg font-display font-bold text-white">
                    Between Lots — Standby
                  </p>
                  <p className="text-sm text-slate-400">
                    Next player will appear here automatically as soon as the Host opens bidding.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-center gap-4 min-w-0">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                          {currentPlayer.category}
                        </p>
                        <h2 className="mt-1 text-2xl font-display font-bold text-white truncate">
                          {currentPlayer.name}
                        </h2>
                        <p className="mt-1 text-xs font-mono text-slate-300 tabular-nums">
                          Base {formatCurrency(currentPlayer.basePrice, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-400">Clock</p>
                      <p className="text-3xl font-mono font-bold text-white tabular-nums">
                        {auction.timerSeconds}s
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">
                        {auction.highestBidderTeamId ? 'Current Highest Bid' : 'Opening Ask'}
                      </p>
                      <p className="mt-1 text-3xl font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(
                          auction.highestBidderTeamId
                            ? auction.currentBid
                            : currentPlayer.basePrice,
                          currency,
                        )}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">Leading Franchise</p>
                      <p className="mt-1 text-xl font-display font-bold text-white">
                        {leadingTeam ? leadingTeam.name : 'No Bids Yet'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {auction.status === 'sold_stamp'
                          ? 'Confirmed SOLD'
                          : auction.status === 'unsold_stamp'
                            ? 'Marked UNSOLD'
                            : auction.status === 'paused'
                              ? 'Paused'
                              : 'Bidding Open'}
                      </p>
                    </div>
                  </div>

                  {auction.bids.length > 0 && (
                    <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                      {auction.bids.slice(0, 5).map((b) => (
                        <div
                          key={b.id}
                          className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-200 font-medium">{b.teamName}</span>
                          <span className="font-mono font-semibold text-amber-400 tabular-nums">
                            {formatCurrency(b.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
              <h3 className="text-base font-display font-bold text-white">Recent Completed Sales</h3>
              {recentSales.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No players sold yet in this session.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {recentSales.map((p) => {
                    const buyer = teams.find((t) => t.id === p.soldToTeamId);
                    return (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{p.name}</p>
                            <p className="text-xs text-slate-400 truncate">
                              {buyer?.name || 'Team'} · {p.category}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                          {formatCurrency(p.soldPrice || 0, currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'pool' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search players..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10">
                {(['all', 'available', 'sold', 'unsold'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap ${
                      statusFilter === st ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-white/10">
              {filteredPlayers.map((p) => {
                const buyer = teams.find((t) => t.id === p.soldToTeamId);
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{p.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {p.batch} · {p.category} · Base {formatCurrency(p.basePrice, currency)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono shrink-0">
                      {p.status === 'sold' ? (
                        <span className="text-emerald-400">
                          {buyer?.shortCode} · {formatCurrency(p.soldPrice || 0, currency)}
                        </span>
                      ) : p.status === 'live' ? (
                        <span className="text-amber-400 font-semibold">Live</span>
                      ) : p.status === 'unsold' ? (
                        <span className="text-red-400">Unsold</span>
                      ) : (
                        <span className="text-slate-400">Available</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((t) => {
              const squad = players.filter((p) => p.status === 'sold' && p.soldToTeamId === t.id);
              return (
                <div
                  key={t.id}
                  className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <TeamBadge team={t} size="md" />
                      <div>
                        <h3 className="text-base font-display font-bold text-white">{t.name}</h3>
                        <p className="text-xs text-slate-400 font-mono">
                          Squad: {getTeamSquadCount(t.id, players)} / {t.maxSquadSize}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Remaining Purse</p>
                      <p className="text-lg font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(t.purseRemaining, currency)}
                      </p>
                    </div>
                  </div>

                  {squad.length > 0 && (
                    <div className="pt-3 border-t border-white/10 space-y-1.5">
                      {squad.map((sp) => (
                        <div key={sp.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">{sp.name}</span>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            {formatCurrency(sp.soldPrice || 0, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {show3DModal && (
        <Auction3DShowcase
          tournamentName={settings.tournamentName}
          currencySymbol={currency}
          leadingTeamName={leadingTeam?.name}
          currentBid={auction.currentBid}
          currentPlayerName={currentPlayer?.name}
          onClose={() => setShow3DModal(false)}
        />
      )}
    </div>
  );
}
```

## FILE: `src/components/RoleLoginScreen.tsx` (355 lines)

```tsx
import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Monitor, ShieldCheck, UserPlus, Users } from 'lucide-react';
import type { PublicBootstrapInfo, RoleType } from '../types/auction';

interface RoleLoginScreenProps {
  bootstrap: PublicBootstrapInfo | null;
  isLoggingIn: boolean;
  errorMessage: string | null;
  onLogin: (role: RoleType, pin: string, teamId?: string) => Promise<boolean>;
  onClearError: () => void;
  onOpenRegistration: () => void;
}

const ROLE_OPTIONS: Array<{
  id: RoleType;
  label: string;
  subtitle: string;
  icon: typeof ShieldCheck;
}> = [
  {
    id: 'host',
    label: 'Host Admin',
    subtitle: 'Control lots, timer, hammer, CSV/JSON import, and access PINs',
    icon: ShieldCheck,
  },
  {
    id: 'manager',
    label: 'Team Manager',
    subtitle: 'Place live franchise bids and track squad purse limits',
    icon: Users,
  },
  {
    id: 'stage',
    label: 'Stage Display',
    subtitle: 'Projector & auditorium big-screen broadcast feed',
    icon: Monitor,
  },
  {
    id: 'viewer',
    label: 'Public Viewer',
    subtitle: 'Read-only live scoreboard, player pool, and sold ledger',
    icon: Eye,
  },
];

export function RoleLoginScreen({
  bootstrap,
  isLoggingIn,
  errorMessage,
  onLogin,
  onClearError,
  onOpenRegistration,
}: RoleLoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<RoleType>('host');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const teams = bootstrap?.teams ?? [];
  const validSelectedTeamId =
    selectedTeamId && teams.some((t) => t.id === selectedTeamId) ? selectedTeamId : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    await onLogin(
      selectedRole,
      pin.trim(),
      selectedRole === 'manager' && validSelectedTeamId ? validSelectedTeamId : undefined,
    );
  };

  const quickFill = (role: RoleType, demoPin: string, teamId?: string) => {
    onClearError();
    setSelectedRole(role);
    setSelectedTeamId(teamId || '');
    setPin(demoPin);
  };

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === selectedRole)!;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Atmospheric Arena Column */}
        <div className="order-2 lg:order-1 lg:col-span-6 relative overflow-hidden border-t lg:border-t-0 lg:border-r border-white/10 flex flex-col justify-between p-8 lg:p-14 min-h-[280px]">
          <img
            src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
            alt="ZBSM Live Auction Broadcast Stage"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-[#090C12]/70 to-[#090C12]/45" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              {bootstrap?.leagueLogo && (
                <img
                  src={bootstrap.leagueLogo}
                  alt="League Logo"
                  className="w-12 h-12 object-contain rounded-lg shrink-0"
                />
              )}
              <p className="text-xs font-medium tracking-wide text-amber-400">
                {bootstrap?.tournamentName || 'ZBSM Premier League Auction'}
              </p>
            </div>
            <h1 className="mt-3 text-3xl lg:text-5xl font-display font-bold tracking-tight text-white text-balance leading-[1.1]">
              Role-Authenticated Live Player Auction
            </h1>
            <p className="mt-4 text-sm lg:text-base text-slate-300 max-w-xl leading-relaxed">
              Isolated command decks for the Auction Host, Franchise Managers, Big-Screen Stage
              Display, and Spectators—synchronized in real time over authoritative server state.
            </p>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-400">Host Deck</p>
              <p className="mt-1 text-sm font-semibold text-white">Full Hammer &amp; Import</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Manager Desk</p>
              <p className="mt-1 text-sm font-semibold text-white">Locked Team Bidding</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Stage Screen</p>
              <p className="mt-1 text-sm font-semibold text-white">Zero-Button Broadcast</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Public Feed</p>
              <p className="mt-1 text-sm font-semibold text-white">Read-Only Tracker</p>
            </div>
          </div>
        </div>

        {/* Right Role Access Gateway */}
        <div className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center p-5 sm:p-10 lg:p-14">
          <div className="w-full max-w-lg space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-amber-400 lg:hidden mb-1">
                  {bootstrap?.tournamentName || 'ZBSM Premier League Auction'}
                </p>
                <h2 className="text-2xl font-display font-bold text-white">Select Access Role</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Choose Host Admin, Team Manager, Stage Display, or Public Viewer and enter your PIN.
                </p>
              </div>
            </div>

            {/* 4 Role Selector Buttons */}
            <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Auction Roles">
              {ROLE_OPTIONS.map((role) => {
                const Icon = role.icon;
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedRole(role.id);
                      onClearError();
                    }}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      active
                        ? 'bg-amber-500/10 border-amber-400/70 text-white'
                        : 'bg-[#111622] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                    />
                    <span className="text-sm font-semibold whitespace-nowrap truncate">
                      {role.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5"
            >
              <div className="pb-4 border-b border-white/10">
                <p className="text-sm font-semibold text-white">{activeRoleMeta.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{activeRoleMeta.subtitle}</p>
              </div>

              {selectedRole === 'manager' && (
                <div>
                  <label
                    htmlFor="team-select"
                    className="block text-xs font-medium text-slate-300 mb-2"
                  >
                    Franchise Team
                  </label>
                  <select
                    id="team-select"
                    value={validSelectedTeamId}
                    onChange={(e) => {
                      setSelectedTeamId(e.target.value);
                      onClearError();
                    }}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="">Auto-detect from unique Team Code</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="role-pin-input"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {selectedRole === 'manager' ? 'Unique Team Code / PIN' : 'Access PIN / Password'}
                  </label>
                  {bootstrap?.usingDefaultPins && selectedRole === 'host' && (
                    <button
                      type="button"
                      onClick={() => quickFill('host', '2026')}
                      className="text-[11px] font-medium text-amber-400 hover:text-amber-300 underline"
                    >
                      Use Starter PIN (2026)
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="role-pin-input"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={
                      selectedRole === 'manager' ? 'Enter team code (e.g. 1001)' : 'Enter PIN code'
                    }
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    className="w-full h-11 pl-10 pr-11 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono tracking-widest text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn || !pin.trim()}
                className="w-full h-11 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4" />
                <span>{isLoggingIn ? 'Verifying PIN...' : `Enter as ${activeRoleMeta.label}`}</span>
              </button>
            </form>

            {/* Separate Dedicated Player Registration Portal Link */}
            <div className="bg-[#111622]/70 border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-white">Want to register as a player?</p>
                <p className="text-[11px] text-slate-400">
                  Open the dedicated public registration page (no auction PIN needed).
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenRegistration}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-semibold text-amber-300 flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Open Registration Portal</span>
              </button>
            </div>

            {bootstrap?.usingDefaultPins && (
              <div className="bg-[#111622]/70 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-300">
                    Starter Access PINs (Click to autofill for testing)
                  </p>
                  <span className="text-xs text-slate-500">Editable inside Host Admin</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => quickFill('host', '2026')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Host Admin</span>
                    <span className="block text-xs font-mono text-amber-400 mt-0.5">2026</span>
                  </button>
                  {bootstrap?.starterTeamId && (
                    <button
                      type="button"
                      onClick={() => quickFill('manager', '1001', bootstrap.starterTeamId)}
                      className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                    >
                      <span className="block text-[11px] text-slate-400">Team 1 Mgr</span>
                      <span className="block text-xs font-mono text-white mt-0.5">1001</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => quickFill('stage', '8888')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Stage Screen</span>
                    <span className="block text-xs font-mono text-white mt-0.5">8888</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => quickFill('viewer', '1111')}
                    className="px-3 py-2 rounded-lg bg-[#090C12] border border-white/10 hover:border-amber-400/50 text-left transition-colors"
                  >
                    <span className="block text-[11px] text-slate-400">Public Viewer</span>
                    <span className="block text-xs font-mono text-white mt-0.5">1111</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
```

## FILE: `src/components/StageDisplayView.tsx` (538 lines)

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, LogOut, Maximize2, Volume2, VolumeX } from 'lucide-react';
import { formatCurrency, getTeamSquadCount, type AuctionSnapshot } from '../types/auction';
import { Auction3DShowcase } from './Auction3DShowcase';
import { ConfettiBurst } from './ConfettiBurst';
import { PlayerAvatar } from './PlayerAvatar';
import { ThreeDotMenu } from './ThreeDotMenu';
import { playAuctionSound } from '../utils/soundEffects';

interface StageDisplayViewProps {
  snapshot: AuctionSnapshot;
  onLogout: () => void;
}

function TeamShieldBadge({
  shortCode,
  color,
  logo,
  size = 'md',
}: {
  shortCode: string;
  color: string;
  logo?: string;
  size?: 'md' | 'lg';
}) {
  const dims = size === 'lg' ? 'w-20 h-24' : 'w-14 h-16';
  const textSize = size === 'lg' ? 'text-lg' : 'text-sm';
  if (logo) {
    const imgBox = size === 'lg' ? 'w-24 h-24 rounded-2xl' : 'w-16 h-16 rounded-xl';
    return (
      <div
        className={`relative overflow-hidden border-2 bg-[#090C12] shrink-0 flex items-center justify-center shadow-lg ${imgBox}`}
        style={{ borderColor: color }}
      >
        <img
          src={logo}
          alt={shortCode}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${dims}`}>
      <svg viewBox="0 0 64 76" className="w-full h-full drop-shadow-lg" aria-hidden="true">
        <path
          d="M32 3L6 13v23c0 17.5 11.2 31.6 26 37 14.8-5.4 26-19.5 26-37V13L32 3z"
          fill={color}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.5"
        />
      </svg>
      <span
        className={`relative z-10 font-mono font-extrabold text-slate-950 tracking-tight -mt-1 ${textSize}`}
      >
        {shortCode}
      </span>
    </div>
  );
}

export function StageDisplayView({ snapshot, onLogout }: StageDisplayViewProps) {
  const { settings, teams, players, auction } = snapshot;
  const currency = settings.currencySymbol;
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [show3DModal, setShow3DModal] = useState(false);

  const prevBidIdRef = useRef<string | undefined>(auction.bids[0]?.id);
  const prevStatusRef = useRef(auction.status);

  useEffect(() => {
    const topBidId = auction.bids[0]?.id;
    if (topBidId && topBidId !== prevBidIdRef.current) {
      playAuctionSound('bid', soundEnabled);
    }
    prevBidIdRef.current = topBidId;
  }, [auction.bids, soundEnabled]);

  useEffect(() => {
    if (auction.status !== prevStatusRef.current) {
      if (auction.status === 'sold_stamp') playAuctionSound('sold', soundEnabled);
      else if (auction.status === 'unsold_stamp') playAuctionSound('unsold', soundEnabled);
      prevStatusRef.current = auction.status;
    }
  }, [auction.status, soundEnabled]);

  useEffect(() => {
    if (auction.status === 'bidding' && auction.timerSeconds > 0 && auction.timerSeconds <= 5) {
      playAuctionSound('tick', soundEnabled);
    }
  }, [auction.status, auction.timerSeconds, soundEnabled]);

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );

  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const stampTeam = useMemo(
    () => teams.find((t) => t.id === auction.lastStampTeamId) ?? null,
    [teams, auction.lastStampTeamId],
  );

  const lastSoldPlayer = useMemo(() => {
    const sold = players.filter((p) => p.status === 'sold');
    return sold.length > 0 ? sold[sold.length - 1] : null;
  }, [players]);

  const lastSoldBuyer = useMemo(
    () => (lastSoldPlayer ? teams.find((t) => t.id === lastSoldPlayer.soldToTeamId) ?? null : null),
    [lastSoldPlayer, teams],
  );

  const soldCount = players.filter((p) => p.status === 'sold').length;
  const availableCount = players.filter((p) => p.status === 'available').length;

  // Circular countdown ring geometry
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const timerRatio =
    auction.timerDuration > 0
      ? Math.max(0, Math.min(1, auction.timerSeconds / auction.timerDuration))
      : 0;
  const strokeDashoffset = ringCircumference * (1 - timerRatio);
  const isUrgentTimer = auction.timerSeconds <= 5;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 relative overflow-hidden flex flex-col justify-between">
      {/* Subtle Atmospheric Stage Backdrop */}
      <img
        src="/src/assets/images/auction_stage_backdrop_1797490275782.jpg"
        alt="Stage Arena"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07090E]/85 via-[#07090E]/75 to-[#07090E] pointer-events-none" />

      {/* Confetti Burst on SOLD */}
      <ConfettiBurst
        active={auction.status === 'sold_stamp'}
        accentColor={stampTeam?.color || '#EAB308'}
      />

      {/* Subtle Unobtrusive Corner Controls (Accessible on Touch & Hover) */}
      <div className="fixed top-4 right-4 z-40 flex items-center gap-2 opacity-60 hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          className="px-3 py-2 rounded-lg bg-slate-900/90 border border-white/15 text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
          <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
        </button>
        <ThreeDotMenu
          label="Stage display options"
          buttonClassName="p-2 rounded-lg bg-slate-900/90 border border-white/15 text-slate-200 hover:text-white hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          items={[
            {
              id: 'toggle-sound',
              label: soundEnabled ? 'Mute Sound' : 'Unmute Sound',
              icon: soundEnabled ? VolumeX : Volume2,
              onClick: () => setSoundEnabled((s) => !s),
            },
            {
              id: 'trophy-3d',
              label: '3D Trophy Showcase',
              icon: Box,
              onClick: () => setShow3DModal(true),
            },
            {
              id: 'fullscreen',
              label: 'Toggle Fullscreen',
              icon: Maximize2,
              onClick: toggleFullscreen,
            },
            {
              id: 'logout',
              label: 'Switch Role',
              icon: LogOut,
              dividerBefore: true,
              onClick: onLogout,
            },
          ]}
        />
      </div>

      {/* Top Broadcast Header */}
      <header className="relative z-10 px-8 lg:px-14 pt-6 pb-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-4 min-w-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-14 h-14 object-contain rounded-lg shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-amber-400">
              Official Live Auction Broadcast
            </p>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight truncate">
              {settings.tournamentName}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-10 text-right font-mono tabular-nums">
          <div>
            <p className="text-xs text-slate-400 font-sans">Sold</p>
            <p className="text-2xl font-bold text-emerald-400">{soldCount}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-sans">Remaining</p>
            <p className="text-2xl font-bold text-white">{availableCount}</p>
          </div>
        </div>
      </header>

      {/* Center Stage Lot Showcase */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-8 lg:px-14 py-6">
        {!currentPlayer ? (
          <div className="max-w-3xl w-full text-center space-y-6 py-12">
            <p className="text-sm font-medium text-amber-400">Standby</p>
            <h2 className="text-4xl lg:text-6xl font-display font-bold text-white tracking-tight text-balance">
              Awaiting Next Player Lot
            </h2>
            <p className="text-base lg:text-lg text-slate-300">
              {availableCount} registered players ready in the pool across {teams.length} franchises.
            </p>
            {lastSoldPlayer && lastSoldBuyer && (
              <div className="mt-8 inline-flex items-center gap-5 px-6 py-4 rounded-2xl bg-[#0F1420]/90 border border-white/15 text-left">
                <PlayerAvatar name={lastSoldPlayer.name} photo={lastSoldPlayer.photo} size="md" />
                <div>
                  <p className="text-xs text-emerald-400 font-medium">Latest Confirmed Signing</p>
                  <p className="text-base font-display font-bold text-white">
                    {lastSoldPlayer.name} → {lastSoldBuyer.name}
                  </p>
                  <p className="text-sm font-mono font-bold text-amber-400 tabular-nums">
                    {formatCurrency(lastSoldPlayer.soldPrice || 0, currency)}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative w-full max-w-6xl bg-[#0F1420]/95 border border-white/15 rounded-2xl p-8 lg:p-11 overflow-hidden">
            {/* SOLD / UNSOLD Stamp & Team Badge Celebration Overlay */}
            {(auction.status === 'sold_stamp' || auction.status === 'unsold_stamp') && (
              <div className="absolute inset-0 z-20 bg-[#07090E]/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                {auction.status === 'sold_stamp' && stampTeam && (
                  <div
                    className="absolute inset-0 opacity-25 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at center, ${stampTeam.color}, transparent 70%)`,
                    }}
                  />
                )}
                <div
                  className={`relative z-10 animate-stage-stamp px-12 py-4 rounded-2xl border-4 font-display font-extrabold text-5xl lg:text-7xl tracking-wider ${
                    auction.status === 'sold_stamp'
                      ? 'border-emerald-400 text-emerald-400 bg-emerald-500/10'
                      : 'border-red-400 text-red-400 bg-red-500/10'
                  }`}
                >
                  {auction.status === 'sold_stamp' ? 'SOLD' : 'UNSOLD'}
                </div>

                {auction.status === 'sold_stamp' && stampTeam ? (
                  <div className="relative z-10 mt-8 flex flex-col items-center gap-5">
                    <div className="flex items-center gap-6">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                        className="border-2 border-emerald-400/60"
                      />
                      <TeamShieldBadge
                        shortCode={stampTeam.shortCode}
                        color={stampTeam.color}
                        logo={stampTeam.logo}
                        size="lg"
                      />
                    </div>
                    <div>
                      <p className="text-2xl lg:text-4xl font-display font-bold text-white">
                        {currentPlayer.name} joins {stampTeam.name}
                      </p>
                      <p className="mt-2 text-3xl lg:text-5xl font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(auction.lastStampAmount, currency)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="relative z-10 mt-6 text-xl lg:text-2xl font-display font-semibold text-slate-300">
                    {currentPlayer.name} moves to the Unsold Pool
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left 5 Cols: Themed Player Profile Card */}
              <div className="lg:col-span-5 flex flex-col items-center lg:items-start gap-5 p-6 rounded-2xl bg-[#07090E]/85 border border-white/10">
                <div className="relative">
                  <PlayerAvatar
                    name={currentPlayer.name}
                    photo={currentPlayer.photo}
                    size="xl"
                    className="rounded-2xl border-amber-400/30"
                  />
                  {currentPlayer.jerseyNumber && (
                    <div className="absolute -bottom-3 -right-3 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-mono font-extrabold text-base shadow-lg">
                      #{currentPlayer.jerseyNumber}
                    </div>
                  )}
                </div>

                <div className="text-center lg:text-left w-full pt-2">
                  <p className="text-sm text-amber-400 font-medium">
                    Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                    {currentPlayer.category}
                  </p>
                  <h2 className="mt-1.5 text-3xl lg:text-4xl font-display font-bold text-white tracking-tight">
                    {currentPlayer.name}
                  </h2>
                  {currentPlayer.notes && (
                    <p className="mt-2 text-sm text-slate-300">{currentPlayer.notes}</p>
                  )}
                  <div className="mt-4 pt-4 border-t border-white/10 flex items-baseline justify-between gap-4">
                    <span className="text-xs text-slate-400">Base Price</span>
                    <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
                      {formatCurrency(currentPlayer.basePrice, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right 7 Cols: Live Bid, Leading Team Shield, Animated Circular Countdown */}
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
                  {/* Current Highest Bid */}
                  <div
                    key={`bid-${auction.currentBid}-${auction.highestBidderTeamId ?? 'base'}`}
                    className="sm:col-span-7 animate-bid-flash p-6 rounded-2xl bg-[#07090E] border border-amber-400/40 flex flex-col justify-center"
                  >
                    <p className="text-xs font-medium text-amber-300">
                      {auction.highestBidderTeamId ? 'Current Highest Bid' : 'Opening Ask'}
                    </p>
                    <p className="mt-2 text-5xl lg:text-6xl font-mono font-bold text-amber-400 tabular-nums tracking-tight">
                      {formatCurrency(
                        auction.highestBidderTeamId
                          ? auction.currentBid
                          : currentPlayer.basePrice,
                        currency,
                      )}
                    </p>
                  </div>

                  {/* Large Animated Circular Countdown Ring */}
                  <div className="sm:col-span-5 p-5 rounded-2xl bg-[#07090E] border border-white/10 flex flex-col items-center justify-center">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                        <circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="8"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r={ringRadius}
                          fill="none"
                          stroke={isUrgentTimer ? '#EF4444' : '#F59E0B'}
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-300"
                        />
                      </svg>
                      <span
                        className={`absolute text-3xl font-mono font-bold tabular-nums ${
                          isUrgentTimer ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {auction.timerSeconds}s
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {auction.status === 'paused'
                        ? 'Timer Paused'
                        : auction.timerSeconds === 0
                          ? 'Time Elapsed'
                          : '+5s Anti-Snipe Clock'}
                    </p>
                  </div>
                </div>

                {/* Leading Franchise Banner + Shield Emblem */}
                <div
                  key={`lead-${leadingTeam?.id ?? 'open'}-${auction.currentBid}`}
                  className="animate-bid-flash p-6 rounded-2xl bg-[#07090E] border flex items-center justify-between gap-5"
                  style={{
                    borderColor: leadingTeam ? `${leadingTeam.color}88` : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Leading Franchise</p>
                    <p className="mt-1 text-2xl lg:text-4xl font-display font-bold text-white truncate">
                      {leadingTeam ? leadingTeam.name : 'Awaiting Opening Bid'}
                    </p>
                  </div>
                  {leadingTeam && (
                    <TeamShieldBadge
                      shortCode={leadingTeam.shortCode}
                      color={leadingTeam.color}
                      logo={leadingTeam.logo}
                      size="md"
                    />
                  )}
                </div>

                {/* Recent Bid Trail */}
                {auction.bids.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {auction.bids.slice(0, 4).map((b, idx) => (
                      <div
                        key={b.id}
                        className={`px-3.5 py-2.5 rounded-xl border ${
                          idx === 0
                            ? 'bg-amber-500/10 border-amber-400/40'
                            : 'bg-[#07090E]/70 border-white/10'
                        }`}
                      >
                        <p className="text-xs text-slate-300 truncate">{b.teamName}</p>
                        <p className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
                          {formatCurrency(b.amount, currency)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Franchise Remaining Budget Bar */}
      <footer className="relative z-10 px-4 sm:px-8 lg:px-14 py-4 border-t border-white/10 bg-[#07090E]/95">
        <div
          className={`grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-2 ${
            teams.length <= 2
              ? 'lg:grid-cols-2'
              : teams.length === 3
                ? 'lg:grid-cols-3'
                : teams.length === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-3 xl:grid-cols-6'
          }`}
        >
          {teams.map((t) => {
            const count = getTeamSquadCount(t.id, players);
            const isLeading = leadingTeam?.id === t.id;
            const budgetRatio =
              t.purseTotal > 0 ? Math.max(0, Math.min(100, (t.purseRemaining / t.purseTotal) * 100)) : 0;

            return (
              <div
                key={t.id}
                className={`px-4 py-3 rounded-xl border transition-colors ${
                  isLeading
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : 'bg-[#0F1420] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-white truncate">
                    {t.name}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {t.shortCode}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                  <span className="text-sm font-bold text-amber-400">
                    {formatCurrency(t.purseRemaining, currency)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {count}/{t.maxSquadSize}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${budgetRatio}%`, backgroundColor: t.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </footer>

      {show3DModal && (
        <Auction3DShowcase
          tournamentName={settings.tournamentName}
          currencySymbol={currency}
          leadingTeamName={leadingTeam?.name}
          currentBid={auction.currentBid}
          currentPlayerName={currentPlayer?.name}
          onClose={() => setShow3DModal(false)}
        />
      )}
    </div>
  );
}
```

## FILE: `src/components/StandaloneRegistrationPage.tsx` (975 lines)

```tsx
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Phone,
  Printer,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import type { PublicBootstrapInfo } from '../types/auction';
import {
  formatCardPlayerId,
  formatCardRole,
  resolveLeagueBranding,
} from '../utils/branding';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { slugifyFilename } from '../utils/auctionExporter';
import {
  exportElementToA4Pdf,
  formatRegistrationDate,
} from '../utils/registrationPdfExporter';
import { PlayerAvatar } from './PlayerAvatar';
import {
  downloadPlayerProfileCardPng,
  PlayerProfileCard,
} from './PlayerProfileCard';

interface StandaloneRegistrationPageProps {
  bootstrap: PublicBootstrapInfo | null;
  onExitToHome: () => void;
  onExitToLogin: () => void;
}

interface RegistrationReceipt {
  id?: string;
  registrationCode: string;
  registeredAt: number;
  name: string;
  age: number;
  batch: string;
  category: string;
  jerseySize: string;
  jerseyName: string;
  jerseyNumber: string;
  mobileNumber: string;
  photo: string;
  basePrice?: number;
  notes?: string;
}

const JERSEY_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
const PLAYER_CATEGORIES: Array<{ value: string; label: string }> = [
  { value: 'Batting', label: 'Batting (ব্যাটিং)' },
  { value: 'Bowling', label: 'Bowling (বোলিং)' },
  { value: 'All-Rounder', label: 'All-Rounder (অলরাউন্ডার)' },
  { value: 'Wicketkeeper', label: 'Wicketkeeper (উইকেটকিপার)' },
];

export function StandaloneRegistrationPage({
  bootstrap,
  onExitToHome,
  onExitToLogin,
}: StandaloneRegistrationPageProps) {
  // Form fields in exact order specified by the Player Registration Guide
  const [photo, setPhoto] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [category, setCategory] = useState<string>('All-Rounder');
  const [jerseySize, setJerseySize] = useState<string>('L');
  const [jerseyName, setJerseyName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const batch = 'General';
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<RegistrationReceipt | null>(() => {
    try {
      const saved = window.localStorage.getItem('zbsm_last_registration_receipt');
      if (!saved) return null;
      const parsed = JSON.parse(saved) as RegistrationReceipt;
      return parsed && parsed.name && parsed.registrationCode ? parsed : null;
    } catch {
      return null;
    }
  });
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const profileCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      if (receipt) {
        window.localStorage.setItem('zbsm_last_registration_receipt', JSON.stringify(receipt));
      } else {
        window.localStorage.removeItem('zbsm_last_registration_receipt');
      }
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [receipt]);

  const isRegistrationOpen = bootstrap?.registrationOpen ?? true;
  const maxRegistrations = bootstrap?.maxRegistrations ?? 100;
  const [liveRegCount, setLiveRegCount] = useState<number>(bootstrap?.registeredCount ?? 0);
  useEffect(() => {
    if (bootstrap?.registeredCount !== undefined) {
      setLiveRegCount(bootstrap.registeredCount);
    }
  }, [bootstrap?.registeredCount]);
  const isRegistrationFull = liveRegCount >= maxRegistrations;
  const remainingSpots = Math.max(0, maxRegistrations - liveRegCount);
  const branding = resolveLeagueBranding(null, bootstrap);
  const tournamentName = branding.leagueName;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      // Compress headshots as compact JPEG (~20–30 KB) via HTML Canvas
      // so 100+ players stay blazing fast across storage, PDF export, and live sync
      const dataUrl = await readImageFileAsDataUrl(file, 360, 0.78, true);
      setPhoto(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process uploaded photo.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPdfNotice(null);

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const parsedAge = Math.round(Number(age));
    if (!age.trim() || !Number.isFinite(parsedAge) || parsedAge < 8 || parsedAge > 99) {
      setErrorMsg('Please enter a valid age between 8 and 99.');
      return;
    }
    if (!jerseyName.trim()) {
      setErrorMsg('Please enter the name to print on your jersey.');
      return;
    }
    if (!jerseyNumber.trim()) {
      setErrorMsg('Please enter your preferred jersey number.');
      return;
    }
    const digits = mobileNumber.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      setErrorMsg('Please enter a valid mobile number (8–15 digits) for confirmation.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/register-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo: photo.trim(),
          name: name.trim(),
          age: parsedAge,
          category,
          jerseySize,
          jerseyName: jerseyName.trim().toUpperCase(),
          jerseyNumber: jerseyNumber.trim(),
          mobileNumber: mobileNumber.trim(),
          batch: batch.trim() || 'General',
          notes: notes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        registrationCode?: string;
        registeredCount?: number;
        maxRegistrations?: number;
        player?: Partial<RegistrationReceipt>;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete registration.');
        return;
      }
      if (typeof data.registeredCount === 'number') {
        setLiveRegCount(data.registeredCount);
      } else {
        setLiveRegCount((c) => c + 1);
      }

      setReceipt({
        id: data.player?.id,
        registrationCode: data.player?.registrationCode || data.registrationCode || 'ZBSM-REG',
        registeredAt: data.player?.registeredAt || Date.now(),
        name: data.player?.name || name.trim(),
        age: data.player?.age ?? parsedAge,
        batch: data.player?.batch || batch.trim() || 'General',
        category: data.player?.category || category,
        jerseySize: data.player?.jerseySize || jerseySize,
        jerseyName: data.player?.jerseyName || jerseyName.trim().toUpperCase(),
        jerseyNumber: data.player?.jerseyNumber || jerseyNumber.trim(),
        mobileNumber: data.player?.mobileNumber || mobileNumber.trim(),
        photo: data.player?.photo ?? photo.trim(),
        basePrice: data.player?.basePrice ?? 1000,
        notes: data.player?.notes ?? (notes.trim() || undefined),
      });
    } catch {
      setErrorMsg('Network error while submitting registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || !receipt || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfNotice(null);
    setErrorMsg(null);
    try {
      const filename = `${slugifyFilename(receipt.name)}-${receipt.registrationCode}-registration-sheet.pdf`;
      await exportElementToA4Pdf(sheetRef.current, filename, 'portrait');
      setPdfNotice('Official A4 Registration PDF downloaded successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not generate registration PDF. Please try printing instead.',
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCardPng = async () => {
    if (!profileCardRef.current || !receipt || downloadingCard) return;
    setDownloadingCard(true);
    setPdfNotice(null);
    setErrorMsg(null);
    try {
      const filename = await downloadPlayerProfileCardPng(profileCardRef.current, receipt.name);
      setPdfNotice(`Player Profile Card PNG downloaded (${filename}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not export Player Profile Card PNG.',
      );
    } finally {
      setDownloadingCard(false);
    }
  };

  const handlePrintSheet = () => {
    window.print();
  };

  const resetForAnother = () => {
    setReceipt(null);
    setPhoto('');
    setName('');
    setAge('');
    setCategory('All-Rounder');
    setJerseySize('L');
    setJerseyName('');
    setJerseyNumber('');
    setMobileNumber('');
    setNotes('');
    setErrorMsg(null);
    setPdfNotice(null);
    try {
      window.localStorage.removeItem('zbsm_last_registration_receipt');
    } catch {
      // Ignore storage errors
    }
  };

  const copyReceiptText = () => {
    if (!receipt) return;
    const summary = [
      `${tournamentName} — Official Player Registration Sheet`,
      `Ref Code: ${receipt.registrationCode}`,
      `Date: ${formatRegistrationDate(receipt.registeredAt)}`,
      `Player Name: ${receipt.name}`,
      `Age: ${receipt.age}`,
      `Category: ${receipt.category}`,
      `Jersey Size: ${receipt.jerseySize}`,
      `Jersey Name: ${receipt.jerseyName}`,
      `Jersey Number: #${receipt.jerseyNumber}`,
      `Mobile: ${receipt.mobileNumber}`,
      `Status: Submitted (Pending Host Verification)`,
    ].join('\n');
    navigator.clipboard?.writeText(summary).then(() => {
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 2000);
    });
  };

  const categoryDisplayLabel = (value: string) =>
    PLAYER_CATEGORIES.find((c) => c.value === value)?.label || value;

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* Standalone Top Header — Hidden when printing A4 PDF */}
      <header className="print:hidden border-b border-white/10 bg-[#090C12]/95 px-5 sm:px-8 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {branding.leagueLogo && (
              <img
                src={branding.leagueLogo}
                alt="League Logo"
                className="w-10 h-10 object-contain rounded-lg shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-amber-400 truncate">{tournamentName}</p>
              <h1 className="text-lg sm:text-xl font-display font-bold text-white tracking-tight">
                Official Player Registration Portal
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitToHome}
              className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={onExitToLogin}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
            >
              Auction Login
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-8 flex items-start justify-center print:p-0">
        <div className="w-full max-w-3xl space-y-6">
          {!isRegistrationOpen || (isRegistrationFull && !receipt) ? (
            <div className="bg-[#111622] border border-amber-500/30 rounded-2xl p-8 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="text-xl font-display font-bold text-white">
                {!isRegistrationOpen
                  ? 'Player Registration is Currently Closed'
                  : `Registration Full (${liveRegCount}/${maxRegistrations})`}
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                {!isRegistrationOpen
                  ? `The Host Admin has closed new player entries for ${tournamentName}. Please contact the tournament organizers if you need an update.`
                  : `All ${maxRegistrations} player slots for ${tournamentName} have been filled. Contact the Host Admin if you need an extra slot.`}
              </p>
            </div>
          ) : receipt ? (
            <div className="space-y-5">
              {/* Action Bar — Hidden when printing */}
              <div className="print:hidden bg-[#111622] border border-emerald-500/35 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      Registration Saved &amp; Sheet Ready
                    </p>
                    <p className="text-xs text-slate-400">
                      Ref <span className="font-mono text-amber-400">{receipt.registrationCode}</span>{' '}
                      saved permanently to the tournament roster.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloadingCard}
                    onClick={() => void handleDownloadCardPng()}
                    className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-opacity whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingCard ? 'Generating PNG...' : 'Download Profile Card PNG'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadPdf()}
                    className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingPdf ? 'Generating PDF...' : 'Download Registration PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSheet}
                    className="px-3.5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print A4</span>
                  </button>
                </div>
              </div>

              {pdfNotice && (
                <div className="print:hidden px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                  {pdfNotice}
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="print:hidden px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              {/* Live Generated Player Profile Card Poster */}
              <div className="print:hidden bg-[#111622] border border-sky-400/25 rounded-2xl p-5 flex flex-col items-center gap-4">
                <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div>
                    <p className="text-sm font-display font-bold text-white">
                      Your Official Player Profile Card
                    </p>
                    <p className="text-xs text-slate-400">
                      Ready to download and share (960 × 1200 high-resolution PNG)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingCard}
                    onClick={() => void handleDownloadCardPng()}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-sky-400 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingCard ? 'Exporting...' : 'Download PNG'}</span>
                  </button>
                </div>
                <div className="w-full flex justify-center overflow-hidden">
                  <div className="origin-top scale-[0.60] sm:scale-[0.80] -mb-[240px] sm:-mb-[120px]">
                    <PlayerProfileCard
                      ref={profileCardRef}
                      leagueName={branding.leagueName}
                      leagueLogo={branding.leagueLogo}
                      cardHeaderTitle={branding.cardHeaderTitle}
                      stampText={branding.cardStampText}
                      playerPhoto={receipt.photo}
                      playerName={receipt.name}
                      roleLabel={formatCardRole(receipt.category)}
                      playerIdLabel={formatCardPlayerId({ registrationCode: receipt.registrationCode })}
                      basePriceLabel={`৳${(receipt.basePrice ?? 1000).toLocaleString('en-US')}`}
                    />
                  </div>
                </div>
              </div>

              {/* Official Printable A4 Registration Sheet (Pure Hex Colors for Flawless PDF Capture) */}
              <div className="overflow-x-auto rounded-2xl shadow-2xl shadow-black/40 print:shadow-none print:overflow-visible">
                <div
                  ref={sheetRef}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#0F172A',
                    padding: '36px',
                    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                    minWidth: '580px',
                    boxSizing: 'border-box',
                  }}
                  className="print-sheet rounded-2xl print:rounded-none print:min-w-0"
                >
                  {/* Sheet Header */}
                  <div
                    style={{
                      borderBottom: '3px solid #D97706',
                      paddingBottom: '18px',
                      marginBottom: '24px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '0.09em',
                          color: '#B45309',
                          textTransform: 'uppercase',
                        }}
                      >
                        Official Player Registration Sheet
                      </div>
                      <h2
                        style={{
                          fontSize: '26px',
                          fontWeight: 800,
                          color: '#0F172A',
                          marginTop: '4px',
                          lineHeight: 1.15,
                        }}
                      >
                        {tournamentName}
                      </h2>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '10px', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>
                        Reference Code
                      </div>
                      <div
                        style={{
                          fontSize: '18px',
                          fontWeight: 800,
                          fontFamily: 'monospace',
                          color: '#B45309',
                          marginTop: '2px',
                        }}
                      >
                        {receipt.registrationCode}
                      </div>
                      <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                        Date: {formatRegistrationDate(receipt.registeredAt)}
                      </div>
                    </div>
                  </div>

                  {/* Player Photo + Headline Summary */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '22px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '12px',
                      padding: '18px',
                      marginBottom: '24px',
                    }}
                  >
                    {receipt.photo ? (
                      <img
                        src={receipt.photo}
                        alt={receipt.name}
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '12px',
                          objectFit: 'cover',
                          border: '2px solid #D97706',
                          flexShrink: 0,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '120px',
                          height: '120px',
                          borderRadius: '12px',
                          backgroundColor: '#0F172A',
                          color: '#F59E0B',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '36px',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {receipt.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A' }}>
                        {receipt.name}
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#B45309', marginTop: '4px' }}>
                        {categoryDisplayLabel(receipt.category)}
                      </div>
                      <div
                        style={{
                          marginTop: '12px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '18px',
                          fontSize: '12px',
                          color: '#334155',
                        }}
                      >
                        <span>
                          <strong>Jersey #:</strong>{' '}
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            #{receipt.jerseyNumber}
                          </span>
                        </span>
                        <span>
                          <strong>Size:</strong>{' '}
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {receipt.jerseySize}
                          </span>
                        </span>
                        <span>
                          <strong>Age:</strong> {receipt.age} yrs
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Structured Table of All Submitted Fields */}
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      border: '1px solid #CBD5E1',
                      fontSize: '13px',
                    }}
                  >
                    <tbody>
                      {[
                        ['1. Player Full Name', receipt.name],
                        ['2. Age', `${receipt.age} Years`],
                        ['3. Playing Category', categoryDisplayLabel(receipt.category)],
                        ['4. Jersey Size', receipt.jerseySize],
                        ['5. Jersey Name (Printed on Back)', receipt.jerseyName],
                        ['6. Jersey Number', `#${receipt.jerseyNumber}`],
                        ['7. Confirmation Mobile Number', receipt.mobileNumber],
                        ['8. Registration Date', formatRegistrationDate(receipt.registeredAt)],
                        ['9. Registration Status', 'Submitted — Pending Host Verification'],
                        ...(receipt.notes ? [['10. Notes / Highlights', receipt.notes]] : []),
                      ].map(([label, value], idx) => (
                        <tr
                          key={label}
                          style={{
                            backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                            borderBottom: '1px solid #E2E8F0',
                          }}
                        >
                          <td
                            style={{
                              padding: '11px 14px',
                              fontWeight: 600,
                              color: '#475569',
                              width: '42%',
                              borderRight: '1px solid #E2E8F0',
                            }}
                          >
                            {label}
                          </td>
                          <td
                            style={{
                              padding: '11px 14px',
                              fontWeight: 700,
                              color: '#0F172A',
                            }}
                          >
                            {value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Official Confirmation Footer */}
                  <div
                    style={{
                      marginTop: '28px',
                      paddingTop: '16px',
                      borderTop: '1px dashed #CBD5E1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                      fontSize: '11px',
                      color: '#64748B',
                    }}
                  >
                    <div>
                      <div>Keep this PDF sheet for tournament check-in and jersey distribution.</div>
                      <div style={{ marginTop: '3px', fontFamily: 'monospace' }}>
                        Verified Entry ID: {receipt.registrationCode}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '5px', width: '160px', color: '#334155', fontWeight: 600 }}>
                        Organizer Signature
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary Post-Submit Actions */}
              <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={copyReceiptText}
                  className="px-4 py-2.5 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  {copiedReceipt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied Confirmation</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Copy Confirmation Slip</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={resetForAnother}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register Another Player</span>
                </button>
              </div>
            </div>
          ) : (
            /* Public Player Registration Form — Exact Field Order from Guide */
            <form
              onSubmit={handleSubmit}
              className="bg-[#111622] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="pb-4 border-b border-white/10 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
                      Player Registration Form
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                      Complete every field to register and download your official Profile Card PNG
                      &amp; A4 Registration Sheet PDF.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                      {liveRegCount} / {maxRegistrations} Registered
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {remainingSpots} {remainingSpots === 1 ? 'spot' : 'spots'} left
                    </p>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#090C12] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((liveRegCount / Math.max(1, maxRegistrations)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Field 1: Player Photo Upload (with live preview, converted to Base64 Data URL via HTML Canvas) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  1. Player Photo (প্লেয়ারের ছবি)
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-[#090C12] border border-white/10">
                  <PlayerAvatar name={name || 'Player'} photo={photo} size="lg" />
                  <div className="flex-1 text-center sm:text-left space-y-2 w-full">
                    <p className="text-xs text-slate-300">
                      Upload a clear headshot/portrait. It is saved permanently and embedded in your
                      A4 PDF sheet.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      <label className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{photo ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {photo && (
                        <button
                          type="button"
                          onClick={() => setPhoto('')}
                          className="px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-red-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Field 2: Player Name */}
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  2. Player Name (সম্পূর্ণ নাম) <span className="text-red-400">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="e.g. Tariqul Islam"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Field 3: Age & Field 4: Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-age" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    3. Age (বয়স) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-age"
                    type="number"
                    required
                    min={8}
                    max={99}
                    placeholder="e.g. 24"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label htmlFor="reg-category" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    4. Category (ক্যাটাগরি) <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="reg-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {PLAYER_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Field 5: Jersey Size, Field 6: Jersey Name, Field 7: Jersey Number */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="reg-jersey-size" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    5. Jersey Size (জার্সি সাইজ) <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="reg-jersey-size"
                    value={jerseySize}
                    onChange={(e) => setJerseySize(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  >
                    {JERSEY_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-jersey-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    6. Jersey Name (জার্সির নাম) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-jersey-name"
                    type="text"
                    required
                    maxLength={24}
                    placeholder="e.g. TARIQ"
                    value={jerseyName}
                    onChange={(e) => setJerseyName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm uppercase font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label htmlFor="reg-jersey-number" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    7. Jersey Number (জার্সি নাম্বার) <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-jersey-number"
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. 45"
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Field 8: Confirmation Mobile Number (Private to Host Admin) */}
              <div className="pt-4 border-t border-white/10">
                <label htmlFor="reg-mobile" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Mobile Number for Confirmation (মোবাইল নাম্বার){' '}
                  <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-mobile"
                    type="tel"
                    required
                    placeholder="e.g. 017XXXXXXXX"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Optional Playing Notes */}
              <div>
                <label htmlFor="reg-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Playing Highlights / Notes (Optional)
                </label>
                <input
                  id="reg-notes"
                  type="text"
                  maxLength={150}
                  placeholder="e.g. Right-arm medium pace, top-order batter"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Submitting Registration...' : 'Submit & Generate Registration Sheet'}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
```

## FILE: `src/components/TeamBadge.tsx` (45 lines)

```tsx
import { useState } from 'react';
import type { Team } from '../types/auction';

interface TeamBadgeProps {
  team: Pick<Team, 'name' | 'shortCode' | 'color' | 'logo'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-9 h-9 text-[11px] rounded-lg',
  md: 'w-11 h-11 text-xs rounded-xl',
  lg: 'w-14 h-14 text-sm rounded-xl',
};

export function TeamBadge({ team, size = 'md', className = '' }: TeamBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (team.logo && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} overflow-hidden border border-white/15 bg-[#090C12] shrink-0 flex items-center justify-center ${className}`}
        style={{ boxShadow: `0 0 0 1px ${team.color}33` }}
      >
        <img
          src={team.logo}
          alt={`${team.name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} flex items-center justify-center font-mono font-bold text-slate-950 shrink-0 ${className}`}
      style={{ backgroundColor: team.color || '#EAB308' }}
    >
      {team.shortCode}
    </div>
  );
}
```

## FILE: `src/components/TeamManagerView.tsx` (1116 lines)

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Gavel,
  ImageDown,
  Lock,
  LogOut,
  Maximize2,
  Phone,
  Search,
  ShieldAlert,
  Shirt,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  computeMaxBidForTeam,
  computeMinBaseReserve,
  formatCurrency,
  getTeamSquadCount,
  type AuctionSnapshot,
} from '../types/auction';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { ThreeDotMenu } from './ThreeDotMenu';
import { playAuctionSound } from '../utils/soundEffects';
import { OfficialSquadCardModal } from './OfficialSquadCardModal';

interface TeamManagerViewProps {
  teamId: string;
  snapshot: AuctionSnapshot;
  connectionState: string;
  errorMessage: string | null;
  authToken?: string;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onLogout: () => void;
  onClearError: () => void;
}

type ManagerTab = 'desk' | 'squad' | 'pool' | 'standings';

export function TeamManagerView({
  teamId,
  snapshot,
  connectionState,
  errorMessage,
  authToken,
  onAction,
  onLogout,
  onClearError,
}: TeamManagerViewProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>('desk');
  const [customBid, setCustomBid] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [poolFilter, setPoolFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSquadCardModal, setShowSquadCardModal] = useState(false);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  const handleCopyPhone = (playerId: string, phone: string) => {
    navigator.clipboard
      ?.writeText(phone)
      .then(() => {
        setCopiedPhoneId(playerId);
        window.setTimeout(() => {
          setCopiedPhoneId((prev) => (prev === playerId ? null : prev));
        }, 2000);
      })
      .catch(() => {});
  };

  const downloadMySquadCsv = async () => {
    if (!authToken || exportingCsv) return;
    setExportingCsv(true);
    setCsvNotice(null);
    try {
      const r = await fetch('/api/export/roster.csv?scope=my_squad', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!r.ok) {
        setCsvNotice('Could not download Excel/CSV sheet. Please try again.');
        return;
      }
      const blob = await r.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = 'zbsm-my-squad.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      setCsvNotice('My Squad Excel/CSV downloaded successfully.');
      window.setTimeout(() => setCsvNotice(null), 3500);
    } catch {
      setCsvNotice('Network error while downloading Excel/CSV sheet.');
    } finally {
      setExportingCsv(false);
    }
  };

  const { settings, teams, players, auction } = snapshot;
  const currency = settings.currencySymbol;

  const prevBidIdRef = useRef<string | undefined>(auction.bids[0]?.id);
  const prevStatusRef = useRef(auction.status);

  useEffect(() => {
    const topBidId = auction.bids[0]?.id;
    if (topBidId && topBidId !== prevBidIdRef.current) {
      playAuctionSound('bid', soundEnabled);
    }
    prevBidIdRef.current = topBidId;
  }, [auction.bids, soundEnabled]);

  useEffect(() => {
    if (auction.status !== prevStatusRef.current) {
      if (auction.status === 'sold_stamp') playAuctionSound('sold', soundEnabled);
      else if (auction.status === 'unsold_stamp') playAuctionSound('unsold', soundEnabled);
      prevStatusRef.current = auction.status;
    }
  }, [auction.status, soundEnabled]);

  useEffect(() => {
    if (auction.status === 'bidding' && auction.timerSeconds > 0 && auction.timerSeconds <= 5) {
      playAuctionSound('tick', soundEnabled);
    }
  }, [auction.status, auction.timerSeconds, soundEnabled]);

  useEffect(() => {
    setCustomBid('');
  }, [auction.currentPlayerId]);

  const myTeam = useMemo(() => teams.find((t) => t.id === teamId) ?? null, [teams, teamId]);
  const currentPlayer = useMemo(
    () => players.find((p) => p.id === auction.currentPlayerId) ?? null,
    [players, auction.currentPlayerId],
  );
  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.highestBidderTeamId) ?? null,
    [teams, auction.highestBidderTeamId],
  );

  const mySquad = useMemo(
    () => players.filter((p) => p.status === 'sold' && p.soldToTeamId === teamId),
    [players, teamId],
  );

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (p.status === 'pool') return false;
      if (poolFilter !== 'all' && p.status !== poolFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [players, searchQuery, poolFilter]);

  if (!myTeam) {
    return (
      <div className="min-h-screen bg-[#090C12] text-slate-100 flex items-center justify-center p-6">
        <div className="bg-[#111622] border border-white/10 rounded-xl p-6 max-w-md text-center space-y-4">
          <p className="text-base font-semibold text-white">Team Assignment Unavailable</p>
          <p className="text-xs text-slate-400">
            Your franchise team may have been updated by the Host Admin.
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
          >
            Return to Role Login
          </button>
        </div>
      </div>
    );
  }

  const openSlots = Math.max(0, myTeam.maxSquadSize - mySquad.length);
  const minBaseUnit = computeMinBaseReserve(players);
  const reserveHeld =
    settings.reserveMinBasePerSlot && openSlots > 1 ? (openSlots - 1) * minBaseUnit : 0;
  const maxAllowedBid = computeMaxBidForTeam(
    myTeam,
    players,
    settings.reserveMinBasePerSlot,
  );
  const squadFull = openSlots === 0;
  const isLeading = auction.highestBidderTeamId === myTeam.id;
  const isBiddingOpen = auction.status === 'bidding';
  const isOpeningBid = auction.highestBidderTeamId === null;
  const nextStepIncrement = settings.bidIncrements[0] || 500;
  const nextOneTapAmount = currentPlayer
    ? isOpeningBid
      ? currentPlayer.basePrice
      : auction.currentBid + nextStepIncrement
    : 0;
  const isOneTapBlockedByReserve = Boolean(
    currentPlayer &&
      isBiddingOpen &&
      !isLeading &&
      !squadFull &&
      settings.allowManagerSelfBid &&
      nextOneTapAmount > maxAllowedBid,
  );

  let bidBlockReason: string | null = null;
  if (!settings.allowManagerSelfBid) {
    bidBlockReason = 'Live manager bidding is temporarily locked by Host Admin.';
  } else if (!currentPlayer) {
    bidBlockReason = 'Waiting for Host Admin to place a player on the block.';
  } else if (!isBiddingOpen) {
    bidBlockReason =
      auction.status === 'paused'
        ? 'Auction timer is currently paused by Host.'
        : auction.status === 'sold_stamp'
          ? 'Lot hammered SOLD. Waiting for next player.'
          : auction.status === 'unsold_stamp'
            ? 'Lot passed UNSOLD. Waiting for next player.'
            : 'Bidding is not active right now.';
  } else if (isLeading) {
    bidBlockReason = 'Your franchise currently holds the highest bid.';
  } else if (squadFull) {
    bidBlockReason = `Your squad is full (${mySquad.length}/${myTeam.maxSquadSize}).`;
  }

  const placeBid = (amount: number): Promise<boolean> => {
    return onAction('bid:place', { teamId: myTeam.id, amount });
  };

  const customBidNum = Math.round(Number(customBid));
  const minCustomBid = currentPlayer
    ? isOpeningBid
      ? currentPlayer.basePrice
      : auction.currentBid + 1
    : 1;
  const customBidInvalid =
    !customBid ||
    !Number.isFinite(customBidNum) ||
    customBidNum < minCustomBid ||
    customBidNum > maxAllowedBid;

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customBidInvalid || bidBlockReason) return;
    const ok = await placeBid(customBidNum);
    if (ok) setCustomBid('');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#090C12]/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2.5 lg:gap-8">
        <div className="flex items-center gap-2.5 min-w-0 max-w-[195px] sm:max-w-[270px] lg:max-w-none shrink-0">
          {settings.leagueLogo && (
            <img
              src={settings.leagueLogo}
              alt="League Logo"
              className="w-7 h-7 object-contain rounded shrink-0"
            />
          )}
          <span className="text-sm sm:text-base font-display font-bold tracking-tight text-white whitespace-nowrap truncate">
            {settings.tournamentName}
          </span>
        </div>

        <nav
          className="order-3 w-full lg:order-none lg:w-auto lg:flex-1 lg:justify-center border-t border-white/10 pt-2 lg:border-t-0 lg:pt-0 flex items-center gap-5 lg:gap-6 overflow-x-auto"
          aria-label="Manager Sections"
        >
          {(
            [
              ['desk', 'Bidding Desk'],
              ['squad', 'My Squad'],
              ['pool', 'Player Pool'],
              ['standings', 'Teams'],
            ] as Array<[ManagerTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`py-1 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabId
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="order-2 lg:order-none flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="px-3 sm:px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Switch Role
          </button>
          <ThreeDotMenu
            label="Manager desk options"
            items={[
              {
                id: 'toggle-sound',
                label: soundEnabled ? 'Mute Sound Alerts' : 'Enable Sound Alerts',
                icon: soundEnabled ? VolumeX : Volume2,
                onClick: () => setSoundEnabled((s) => !s),
              },
              {
                id: 'squad-card',
                label: 'Official Squad Card',
                icon: ImageDown,
                onClick: () => setShowSquadCardModal(true),
              },
              {
                id: 'fullscreen',
                label: 'Toggle Fullscreen',
                icon: Maximize2,
                onClick: toggleFullscreen,
              },
              {
                id: 'nav-desk',
                label: 'Bidding Desk',
                icon: Gavel,
                dividerBefore: true,
                onClick: () => setActiveTab('desk'),
              },
              {
                id: 'nav-squad',
                label: 'My Squad',
                icon: Users,
                onClick: () => setActiveTab('squad'),
              },
              {
                id: 'nav-pool',
                label: 'Player Pool',
                icon: Search,
                onClick: () => setActiveTab('pool'),
              },
              {
                id: 'nav-standings',
                label: 'All Teams',
                icon: Trophy,
                onClick: () => setActiveTab('standings'),
              },
              {
                id: 'logout',
                label: 'Switch Role',
                icon: LogOut,
                dividerBefore: true,
                onClick: onLogout,
              },
            ]}
          />
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Franchise Identity & Purse Strip */}
        <div className="bg-[#111622] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <TeamBadge team={myTeam} size="lg" />
            <div className="min-w-0">
              <p className="text-xs text-slate-400">
                Team Manager Desk ·{' '}
                <span className={connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}>
                  {connectionState === 'connected' ? 'Live Sync' : 'Reconnecting'}
                </span>
              </p>
              <h1 className="text-xl font-display font-bold text-white truncate">{myTeam.name}</h1>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-5 sm:gap-8">
            <div>
              <p className="text-xs text-slate-400">Remaining Purse</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-amber-400 tabular-nums">
                {formatCurrency(myTeam.purseRemaining, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Slot Reserve Held</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-slate-200 tabular-nums">
                {formatCurrency(reserveHeld, currency)}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {reserveHeld > 0
                  ? `${openSlots - 1} open × ${formatCurrency(minBaseUnit, currency)}`
                  : 'No slot hold'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Max Safe Bid</p>
              <p
                className={`mt-0.5 text-lg sm:text-xl font-mono font-bold tabular-nums ${
                  maxAllowedBid <= 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {formatCurrency(maxAllowedBid, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Open Slots</p>
              <p className="mt-0.5 text-lg sm:text-xl font-mono font-bold text-white tabular-nums">
                {openSlots} left
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {mySquad.length} / {myTeam.maxSquadSize} signed
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-white/15 hover:border-white/30 text-slate-200"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {auction.status === 'sold_stamp' &&
          auction.lastStampTeamId === myTeam.id &&
          currentPlayer && (
            <div className="px-4 py-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-sm font-semibold text-white">
                  Signing Locked: {currentPlayer.name} joined {myTeam.name} for{' '}
                  <span className="font-mono text-emerald-300">
                    {formatCurrency(auction.lastStampAmount, currency)}
                  </span>
                </p>
              </div>
              <span className="text-xs text-emerald-300 font-mono">Purse Updated</span>
            </div>
          )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-medium text-red-300 hover:text-white underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: BIDDING DESK */}
        {activeTab === 'desk' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-[#111622] border border-white/10 rounded-xl p-6">
              {!currentPlayer ? (
                <div className="py-16 text-center space-y-3">
                  <Gavel className="w-10 h-10 text-slate-500 mx-auto" />
                  <h2 className="text-xl font-display font-bold text-white">
                    Waiting for Next Player Lot
                  </h2>
                  <p className="text-sm text-slate-400">
                    The Auction Host will place the next player on the stage shortly.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                    <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                      <PlayerAvatar
                        name={currentPlayer.name}
                        photo={currentPlayer.photo}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-400 leading-relaxed break-words">
                          Lot #{currentPlayer.lotOrder} · {currentPlayer.batch} ·{' '}
                          {currentPlayer.category}
                        </p>
                        <h2 className="mt-1 text-xl sm:text-2xl font-display font-bold text-white leading-tight break-words">
                          {currentPlayer.name}
                        </h2>
                        <p className="mt-1 text-xs font-mono text-slate-300 tabular-nums">
                          Base Price: {formatCurrency(currentPlayer.basePrice, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:block sm:text-right pt-3 sm:pt-0 border-t border-white/10 sm:border-t-0 shrink-0">
                      <p className="text-xs text-slate-400">
                        +5s Anti-Snipe · {settings.autoHammerOnExpiry ?? true ? 'Auto-Lock' : 'Timer'}
                      </p>
                      <p
                        className={`text-3xl sm:text-4xl font-mono font-bold tabular-nums leading-none sm:mt-1 ${
                          auction.timerSeconds <= 5 ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {auction.timerSeconds}s
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">
                        {isOpeningBid ? 'Base Ask' : 'Current Highest Bid'}
                      </p>
                      <p className="mt-1 text-3xl font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency(
                          isOpeningBid ? currentPlayer.basePrice : auction.currentBid,
                          currency,
                        )}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#090C12] border border-white/10">
                      <p className="text-xs text-slate-400">Leading Franchise</p>
                      <p className="mt-1 text-xl font-display font-bold text-white">
                        {leadingTeam ? leadingTeam.name : 'Open Floor'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {isLeading
                          ? 'Your team leads this lot'
                          : leadingTeam
                            ? 'Outbid to take the lead'
                            : 'Be the first to place opening bid'}
                      </p>
                    </div>
                  </div>

                  {auction.bids.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-medium text-slate-400">Recent Bids</p>
                      <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[#090C12]">
                        {auction.bids.slice(0, 4).map((b) => (
                          <div
                            key={b.id}
                            className="px-3.5 py-2 flex items-center justify-between text-xs"
                          >
                            <span className="text-slate-200 font-medium">{b.teamName}</span>
                            <span className="font-mono font-semibold text-amber-400 tabular-nums">
                              {formatCurrency(b.amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Right 5 Cols: Strictly Scoped Team Bid Console */}
            <section className="lg:col-span-5 bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-display font-bold text-white">
                    Bid Paddle · {myTeam.shortCode}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Authorized exclusively for {myTeam.name}. Auto-locks when purse reserve is
                    required for remaining slots.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-300 tabular-nums shrink-0">
                  Max {formatCurrency(maxAllowedBid, currency)}
                </span>
              </div>

              {bidBlockReason ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[60px] px-5 py-3.5 rounded-xl bg-slate-800/80 text-slate-500 font-display font-bold text-base flex items-center justify-center gap-2.5 cursor-not-allowed border border-white/5"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      {isLeading
                        ? 'HOLDING HIGHEST BID'
                        : squadFull
                          ? 'SQUAD FULL · BID LOCKED'
                          : 'BID NOW'}
                    </span>
                  </button>
                  <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex items-start gap-3">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-300 leading-relaxed">{bidBlockReason}</p>
                  </div>
                </div>
              ) : (
                currentPlayer && (
                  <div className="space-y-4">
                    {/* Prominent One-Tap Primary BID NOW Button */}
                    <button
                      type="button"
                      disabled={isOneTapBlockedByReserve}
                      onClick={() => placeBid(nextOneTapAmount)}
                      className={`w-full min-h-[64px] px-5 py-3.5 rounded-xl font-display font-bold transition-all flex items-center justify-between gap-4 ${
                        isOneTapBlockedByReserve
                          ? 'bg-slate-800 text-slate-500 border border-red-500/30 cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 shadow-lg shadow-amber-500/15'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        {isOneTapBlockedByReserve ? (
                          <Lock className="w-5 h-5 shrink-0 text-red-400" />
                        ) : (
                          <Gavel className="w-5 h-5 shrink-0" />
                        )}
                        <span>
                          <span className="block text-base leading-tight">
                            {isOneTapBlockedByReserve ? 'BID LOCKED' : 'BID NOW'}
                          </span>
                          <span className="block text-[11px] font-sans font-semibold opacity-80 mt-0.5">
                            {isOpeningBid
                              ? 'Opening Base Bid'
                              : `Next Step (+${formatCurrency(nextStepIncrement, currency)})`}
                          </span>
                        </span>
                      </span>
                      <span className="text-xl sm:text-2xl font-mono font-bold tabular-nums shrink-0">
                        {formatCurrency(nextOneTapAmount, currency)}
                      </span>
                    </button>

                    {isOneTapBlockedByReserve && (
                      <div
                        role="status"
                        className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5"
                      >
                        <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-200 leading-relaxed">
                          Auto-Disabled: Next bid (
                          <span className="font-mono font-semibold">
                            {formatCurrency(nextOneTapAmount, currency)}
                          </span>
                          ) exceeds your Max Safe Bid (
                          <span className="font-mono font-semibold">
                            {formatCurrency(maxAllowedBid, currency)}
                          </span>
                          )
                          {reserveHeld > 0
                            ? ` after reserving ${formatCurrency(reserveHeld, currency)} for ${openSlots - 1} remaining open slot(s).`
                            : ' with your remaining purse.'}
                        </p>
                      </div>
                    )}

                    {/* Higher Jump Increments */}
                    {!isOpeningBid && settings.bidIncrements.length > 1 && (
                      <div className="space-y-2">
                        <p className="text-xs text-slate-400">Quick Jump Increments</p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {settings.bidIncrements.slice(1).map((inc) => {
                            const targetAmt = auction.currentBid + inc;
                            const tooHigh = targetAmt > maxAllowedBid;
                            return (
                              <button
                                key={inc}
                                type="button"
                                disabled={tooHigh}
                                onClick={() => placeBid(targetAmt)}
                                className="min-h-[52px] px-3.5 py-2.5 rounded-xl bg-[#090C12] hover:bg-slate-800/80 border border-white/15 hover:border-amber-400/60 disabled:opacity-40 disabled:hover:border-white/15 disabled:cursor-not-allowed text-white text-left transition-colors"
                              >
                                <span className="block text-[11px] font-semibold text-amber-400">
                                  +{formatCurrency(inc, currency)}
                                </span>
                                <span className="block mt-0.5 text-sm font-mono font-bold tabular-nums">
                                  {formatCurrency(targetAmt, currency)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleCustomBidSubmit} className="pt-3 border-t border-white/10 space-y-2">
                      <label className="block text-xs text-slate-400">
                        Custom Bid (Min{' '}
                        <span className="font-mono text-slate-300">
                          {formatCurrency(minCustomBid, currency)}
                        </span>{' '}
                        · Max Safe{' '}
                        <span className="font-mono text-slate-300">
                          {formatCurrency(maxAllowedBid, currency)}
                        </span>
                        )
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={minCustomBid}
                          max={maxAllowedBid}
                          disabled={maxAllowedBid < minCustomBid}
                          placeholder={
                            maxAllowedBid < minCustomBid
                              ? 'Reserve limit reached'
                              : String(nextOneTapAmount)
                          }
                          value={customBid}
                          onChange={(e) => setCustomBid(e.target.value)}
                          className="flex-1 h-11 px-3 rounded-lg bg-[#090C12] border border-white/15 text-sm font-mono text-white disabled:opacity-50 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={customBidInvalid}
                          className="px-4 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white whitespace-nowrap"
                        >
                          Submit Bid
                        </button>
                      </div>
                      {customBid && Number.isFinite(customBidNum) && customBidNum > maxAllowedBid && (
                        <p className="text-[11px] text-red-400">
                          Exceeds Max Safe Bid ({formatCurrency(maxAllowedBid, currency)}) due to
                          open slot reserve.
                        </p>
                      )}
                    </form>
                  </div>
                )
              )}
            </section>

            {/* Full-width Live Acquired Squad & Open Roster Slots Panel */}
            <section className="lg:col-span-12 bg-[#111622] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="text-base font-display font-bold text-white">
                    Live Acquired Squad · {mySquad.length}/{myTeam.maxSquadSize} Signed
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs text-slate-400 tabular-nums">
                    {openSlots} open roster {openSlots === 1 ? 'slot' : 'slots'} remaining
                    {reserveHeld > 0
                      ? ` · ${formatCurrency(reserveHeld, currency)} reserved (${formatCurrency(minBaseUnit, currency)} min/slot)`
                      : ''}
                  </p>
                  {mySquad.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('squad')}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300 underline whitespace-nowrap"
                    >
                      View Contact & Jersey Details
                    </button>
                  )}
                </div>
              </div>

              {mySquad.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  No signings locked yet for {myTeam.name}. Win your first lot above—signed players
                  appear here live.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {mySquad.map((p) => {
                    const jerseyTag = [
                      p.jerseyNumber ? `#${p.jerseyNumber}` : null,
                      p.jerseySize ? p.jerseySize : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-xl bg-[#090C12] border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{p.name}</p>
                              <p className="text-xs text-slate-400 truncate">
                                {p.batch} · {p.category}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                            {formatCurrency(p.soldPrice || 0, currency)}
                          </span>
                        </div>
                        {(jerseyTag || p.mobileNumber) && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-300 font-mono">
                            <span className="truncate">{jerseyTag || 'No jersey info'}</span>
                            {p.mobileNumber && (
                              <a
                                href={`tel:${p.mobileNumber.replace(/[^\d+]/g, '')}`}
                                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 shrink-0"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{p.mobileNumber}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: MY SQUAD */}
        {activeTab === 'squad' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-display font-bold text-white">
                {myTeam.name} Squad ({mySquad.length}/{myTeam.maxSquadSize})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {authToken && (
                  <button
                    type="button"
                    disabled={mySquad.length === 0 || exportingCsv}
                    onClick={() => void downloadMySquadCsv()}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 disabled:opacity-40 text-xs font-semibold text-emerald-300 flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{exportingCsv ? 'Downloading...' : 'Download Excel / CSV'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSquadCardModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#090C12] hover:bg-slate-800 border border-white/15 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-2 whitespace-nowrap transition-colors"
                >
                  <ImageDown className="w-4 h-4 text-amber-400" />
                  <span>Official Squad Card (.PNG)</span>
                </button>
              </div>
            </div>
            {csvNotice && (
              <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3.5 py-2">
                {csvNotice}
              </p>
            )}
            {showSquadCardModal && (
              <OfficialSquadCardModal
                team={myTeam}
                snapshot={snapshot}
                canEdit={false}
                onClose={() => setShowSquadCardModal(false)}
              />
            )}
            {mySquad.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No players acquired yet. Win bids on the Bidding Desk to build your squad.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mySquad.map((p) => {
                  const cleanPhone = p.mobileNumber
                    ? p.mobileNumber.replace(/[^\d+]/g, '')
                    : '';
                  const isCopied = copiedPhoneId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-[#090C12] border border-white/10 flex flex-col gap-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar name={p.name} photo={p.photo} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white break-words">
                              {p.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {p.batch} · {p.category}
                              {p.playingStyle ? ` · ${p.playingStyle}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                          {formatCurrency(p.soldPrice || 0, currency)}
                        </span>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
                        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                          <div>
                            <p className="text-[11px] text-slate-500">Category</p>
                            <p className="text-slate-200 font-medium">{p.category || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Age</p>
                            <p className="text-slate-200 font-mono">
                              {p.age ? `${p.age} yrs` : '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Jersey Number</p>
                            <p className="text-amber-400 font-mono font-semibold">
                              {p.jerseyNumber ? `#${p.jerseyNumber}` : 'Not set'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Jersey Size</p>
                            <p className="text-slate-200 font-mono">
                              {p.jerseySize || 'Not set'}
                            </p>
                          </div>
                          <div className="col-span-2 flex items-center gap-2 min-w-0">
                            <Shirt className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="text-[11px] text-slate-500 shrink-0">
                              Jersey Name:
                            </span>
                            <span className="text-slate-200 font-medium truncate">
                              {p.jerseyName || 'Not set'}
                            </span>
                          </div>
                          {p.registrationCode && (
                            <div className="col-span-2 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-500">Reg. Code</span>
                              <span className="font-mono text-slate-300">
                                {p.registrationCode}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2.5 border-t border-white/10">
                          <p className="text-[11px] text-slate-500 mb-1.5">Player Contact</p>
                          {p.mobileNumber ? (
                            <div className="flex items-center gap-2">
                              <a
                                href={`tel:${cleanPhone}`}
                                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono font-semibold flex items-center justify-center gap-2 transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{p.mobileNumber}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(p.id, p.mobileNumber || '')}
                                aria-label={`Copy ${p.name}'s phone number`}
                                className="px-3 py-2 rounded-lg bg-[#111622] hover:bg-slate-800 border border-white/15 text-slate-200 flex items-center gap-1.5 shrink-0 transition-colors"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-[11px] text-emerald-400">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span className="text-[11px]">Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 italic">
                              No mobile number recorded for this player. Contact Host Admin.
                            </p>
                          )}
                        </div>

                        {p.notes && (
                          <div className="pt-2 border-t border-white/10">
                            <p className="text-[11px] text-slate-500 mb-0.5">Notes</p>
                            <p className="text-slate-300 leading-relaxed break-words">
                              {p.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: PLAYER POOL (PUBLIC INFO ONLY — PRIVATE DETAILS RESTRICTED TO MY SQUAD) */}
        {activeTab === 'pool' && (
          <section className="bg-[#111622] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search pool..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#090C12] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#090C12] border border-white/10">
                {(['all', 'available', 'sold', 'unsold'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPoolFilter(st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap ${
                      poolFilter === st ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredPool.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No players match your filter.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {filteredPool.map((p) => {
                  const buyer = teams.find((t) => t.id === p.soldToTeamId);
                  return (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar name={p.name} photo={p.photo} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{p.name}</p>
                          <p className="text-xs text-slate-400 truncate">
                            {p.batch} · {p.category} · Base {formatCurrency(p.basePrice, currency)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono shrink-0">
                        {p.status === 'sold' ? (
                          <span className="text-emerald-400">
                            {buyer?.shortCode} · {formatCurrency(p.soldPrice || 0, currency)}
                          </span>
                        ) : p.status === 'live' ? (
                          <span className="text-amber-400 font-semibold">Live</span>
                        ) : p.status === 'unsold' ? (
                          <span className="text-red-400">Unsold</span>
                        ) : (
                          <span className="text-slate-400">Available</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: STANDINGS */}
        {activeTab === 'standings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((t) => {
              const count = getTeamSquadCount(t.id, players);
              return (
                <div
                  key={t.id}
                  className="bg-[#111622] border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <TeamBadge team={t} size="md" />
                    <div>
                      <p className="text-base font-display font-bold text-white">{t.name}</p>
                      <p className="text-xs text-slate-400 font-mono">
                        Squad: {count} / {t.maxSquadSize}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Remaining Purse</p>
                    <p className="text-lg font-mono font-bold text-amber-400 tabular-nums">
                      {formatCurrency(t.purseRemaining, currency)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
```

## FILE: `src/components/ThreeDotMenu.tsx` (176 lines)

```tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, type LucideIcon } from 'lucide-react';

export interface ThreeDotMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

interface ThreeDotMenuProps {
  items: ThreeDotMenuItem[];
  label?: string;
  align?: 'left' | 'right';
  buttonClassName?: string;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export function ThreeDotMenu({
  items,
  label = 'More options',
  align = 'right',
  buttonClassName,
}: ThreeDotMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visibleItems = items.filter(Boolean);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const estimatedHeight = Math.min(440, visibleItems.length * 36 + 24);
      const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 12 && rect.top > window.innerHeight / 2;

      const next: MenuCoords = {};
      if (openUpward) {
        next.bottom = Math.max(8, window.innerHeight - rect.top + 6);
      } else {
        next.top = Math.max(8, rect.bottom + 6);
      }

      if (align === 'right') {
        next.right = Math.max(8, window.innerWidth - rect.right);
      } else {
        next.left = Math.max(8, rect.left);
      }
      setCoords(next);
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, align, visibleItems.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <div className="relative inline-flex shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          buttonClassName ||
          'p-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#090C12] text-slate-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400'
        }
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              right: coords.right,
            }}
            className="z-[100] min-w-[224px] max-h-[min(75vh,440px)] overflow-y-auto rounded-xl bg-[#111622] border border-white/15 shadow-2xl py-1.5 backdrop-blur"
          >
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const showDivider =
                item.dividerBefore || (item.danger && idx > 0 && !visibleItems[idx - 1].danger);
              return (
                <div key={item.id}>
                  {showDivider && <div className="my-1 border-t border-white/10" />}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      item.danger
                        ? 'text-red-300 hover:bg-red-500/15 hover:text-red-200'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          item.danger ? 'text-red-400' : 'text-amber-400'
                        }`}
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
```

## FILE: `src/hooks/useAuctionSync.ts` (243 lines)

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuctionSnapshot, AuthSession, PublicBootstrapInfo, RoleType } from '../types/auction';

const SESSION_STORAGE_KEY = 'zbsm_auction_session_v1';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected';

export function useAuctionSync() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapInfo | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });
  const [snapshot, setSnapshot] = useState<AuctionSnapshot | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = (await res.json()) as PublicBootstrapInfo;
        setBootstrap(data);
      }
    } catch {
      // Ignore transient network errors during boot
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const logout = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close(1000, 'Logout');
      wsRef.current = null;
    }
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    setSnapshot(null);
    setConnectionState('disconnected');
    setErrorMessage(null);
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const login = useCallback(
    async (role: RoleType, pin: string, teamId?: string): Promise<boolean> => {
      setIsLoggingIn(true);
      setErrorMessage(null);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, pin, teamId }),
        });
        const data = (await res.json()) as AuthSession & { error?: string };
        if (!res.ok) {
          setErrorMessage(data.error || 'Authentication failed.');
          return false;
        }
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
        setSession(data);
        return true;
      } catch {
        setErrorMessage('Unable to reach auction server. Please try again.');
        return false;
      } finally {
        setIsLoggingIn(false);
      }
    },
    [],
  );

  // Verify stored session & maintain live WebSocket connection
  useEffect(() => {
    if (!session?.token) return;

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(session.token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setConnectionState('connected');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            payload?: AuctionSnapshot;
            timerSeconds?: number;
            message?: string;
          };
          if (msg.type === 'state:sync' && msg.payload) {
            setSnapshot(msg.payload);
          } else if (msg.type === 'timer:tick' && typeof msg.timerSeconds === 'number') {
            setSnapshot((prev) =>
              prev
                ? {
                    ...prev,
                    auction: {
                      ...prev.auction,
                      timerSeconds: msg.timerSeconds!,
                    },
                  }
                : prev,
            );
          } else if (msg.type === 'action:error' && msg.message) {
            setErrorMessage(msg.message);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = (event) => {
        if (cancelled) return;
        if (event.code === 4001) {
          // Token expired or invalidated after server secret change
          logout();
          setErrorMessage('Session expired or PIN invalidated. Please sign in again.');
          return;
        }
        setConnectionState('reconnecting');
        const delay = Math.min(5000, 1000 * 2 ** reconnectAttemptRef.current);
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    // Immediate initial REST fetch so UI renders without waiting for WS handshake
    fetch('/api/state', {
      headers: { Authorization: `Bearer ${session.token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AuctionSnapshot;
          if (!cancelled) setSnapshot(data);
        }
      })
      .catch(() => {
        // WS will retry
      });

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Cleanup');
        wsRef.current = null;
      }
    };
  }, [session?.token, logout]);

  const sendAction = useCallback(
    async (type: string, payload: Record<string, unknown> = {}): Promise<boolean> => {
      if (!session?.token) return false;
      setErrorMessage(null);

      try {
        const res = await fetch('/api/action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ type, payload }),
        });
        if (res.status === 401) {
          logout();
          setErrorMessage('Session expired or PIN updated. Please sign in again.');
          return false;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          snapshot?: AuctionSnapshot;
        };
        if (!res.ok) {
          setErrorMessage(data.error || 'Action rejected by server.');
          return false;
        }
        if (data.snapshot) {
          setSnapshot(data.snapshot);
        }
        return true;
      } catch {
        setErrorMessage('Connection lost while sending command.');
        return false;
      }
    },
    [session?.token, logout],
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  return {
    bootstrap,
    session,
    snapshot,
    connectionState,
    errorMessage,
    isLoggingIn,
    login,
    logout,
    sendAction,
    clearError,
  };
}
```

## FILE: `src/index.css` (87 lines)

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@layer base {
  :root {
    --font-display: 'Outfit', system-ui, sans-serif;
    --font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  }

  body {
    font-family: var(--font-sans);
    background-color: #090C12;
    color: #F1F5F9;
  }

  h1, h2, h3, .font-display {
    font-family: var(--font-display);
  }

  .font-mono, .tabular-nums {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }
}

@keyframes stageStampIn {
  0% {
    opacity: 0;
    transform: scale(1.18) rotate(-4deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-2deg);
  }
}

.animate-stage-stamp {
  animation: stageStampIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes bidFlashIn {
  0% {
    opacity: 0.78;
    transform: scale(1.025);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-bid-flash {
  animation: bidFlashIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@media (prefers-reduced-motion: reduce) {
  .animate-stage-stamp,
  .animate-bid-flash {
    animation: none;
  }
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }

  html,
  body {
    background: #FFFFFF !important;
    color: #0F172A !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .print-sheet {
    box-shadow: none !important;
    border-radius: 0 !important;
    padding: 16px !important;
    width: 100% !important;
    min-width: 0 !important;
  }
}

```

## FILE: `src/main.tsx` (11 lines)

```tsx
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
```

## FILE: `src/types/auction.ts` (176 lines)

```ts
export type RoleType = 'host' | 'manager' | 'stage' | 'viewer';

export type PlayerStatus = 'pool' | 'available' | 'live' | 'sold' | 'unsold';

export interface PlayerProfile {
  id: string;
  name: string;
  photo: string;
  batch: string;
  category: string;
  basePrice: number;
  status: PlayerStatus;
  soldPrice?: number;
  soldToTeamId?: string;
  jerseyNumber?: string;
  jerseyName?: string;
  jerseySize?: string;
  age?: number;
  playingStyle?: string;
  mobileNumber?: string;
  registrationCode?: string;
  registeredAt?: number;
  notes?: string;
  lotOrder: number;
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  logo?: string;
  purseTotal: number;
  purseRemaining: number;
  maxSquadSize: number;
  managerPin?: string;
  players?: string[];
}

export interface BidEntry {
  id: string;
  playerId: string;
  teamId: string;
  teamName: string;
  teamColor: string;
  amount: number;
  placedByRole: 'host' | 'manager';
  timestamp: number;
}

export type AuctionBlockStatus =
  | 'idle'
  | 'bidding'
  | 'paused'
  | 'sold_stamp'
  | 'unsold_stamp';

export interface AuctionBlockState {
  status: AuctionBlockStatus;
  currentPlayerId: string | null;
  currentBid: number;
  highestBidderTeamId: string | null;
  timerSeconds: number;
  timerDuration: number;
  lastStampTeamId: string | null;
  lastStampAmount: number;
  bids: BidEntry[];
}

export interface AuctionSettings {
  tournamentName: string;
  currencySymbol: string;
  defaultTimerSeconds: number;
  bidResetSeconds: number;
  bidIncrements: number[];
  allowManagerSelfBid: boolean;
  reserveMinBasePerSlot: boolean;
  autoHammerOnExpiry: boolean;
  registrationOpen?: boolean;
  maxRegistrations?: number;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  cardStampText?: string;
}

export interface RolePinsConfig {
  hostPin: string;
  stagePin: string;
  viewerPin: string;
}

export interface ConnectedPresence {
  host: number;
  manager: number;
  stage: number;
  viewer: number;
  teamManagersOnline: string[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  type: 'bid' | 'sold' | 'unsold' | 'import' | 'auth' | 'system';
  message: string;
}

export interface AuctionSnapshot {
  settings: AuctionSettings;
  teams: Team[];
  players: PlayerProfile[];
  auction: AuctionBlockState;
  presence: ConnectedPresence;
  activityLog: ActivityLogEntry[];
  pins?: RolePinsConfig;
}

export interface AuthSession {
  token: string;
  role: RoleType;
  teamId?: string;
  teamName?: string;
  authenticatedAt: number;
}

export interface PublicBootstrapInfo {
  tournamentName: string;
  teams: Array<{
    id: string;
    name: string;
    shortCode: string;
    color: string;
    logo?: string;
  }>;
  usingDefaultPins: boolean;
  starterTeamId?: string;
  registrationOpen?: boolean;
  registeredCount?: number;
  maxRegistrations?: number;
  leagueLogo?: string;
  cardHeaderTitle?: string;
  cardStampText?: string;
}

export function formatCurrency(amount: number, symbol = '৳'): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${symbol}${safe.toLocaleString('en-US')}`;
}

export function getTeamSquadCount(teamId: string, players: PlayerProfile[]): number {
  return players.filter((p) => p.status === 'sold' && p.soldToTeamId === teamId).length;
}

export function computeMinBaseReserve(players: PlayerProfile[]): number {
  const availableOrUnsold = players.filter(
    (p) => p.status === 'available' || p.status === 'unsold' || p.status === 'live',
  );
  if (availableOrUnsold.length === 0) return 500;
  return Math.min(...availableOrUnsold.map((p) => p.basePrice));
}

export function computeMaxBidForTeam(
  team: Team,
  players: PlayerProfile[],
  reserveMinBasePerSlot: boolean,
): number {
  const currentCount = getTeamSquadCount(team.id, players);
  const slotsLeft = team.maxSquadSize - currentCount;
  if (slotsLeft <= 0) return 0;
  if (!reserveMinBasePerSlot || slotsLeft === 1) {
    return team.purseRemaining;
  }
  const minBase = computeMinBaseReserve(players);
  const reserved = (slotsLeft - 1) * minBase;
  return Math.max(0, team.purseRemaining - reserved);
}
```

## FILE: `src/utils/auctionExporter.ts` (724 lines)

```ts
import { toPng } from 'html-to-image';
import {
  formatCurrency,
  type AuctionSnapshot,
  type PlayerProfile,
  type Team,
} from '../types/auction';

export interface FixtureTeamExport {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  logo?: string;
  purseTotal: number;
  purseSpent: number;
  purseRemaining: number;
  maxSquadSize: number;
  squadCount: number;
  openSlots: number;
  roster: Array<{
    id: string;
    name: string;
    photo: string;
    batch: string;
    category: string;
    playingStyle?: string;
    jerseyNumber?: string;
    jerseySize?: string;
    basePrice: number;
    soldPrice: number;
    lotOrder: number;
    notes?: string;
  }>;
}

export interface FixtureExportPayload {
  schemaVersion: 'zbsm-auction-export/v1';
  exportedAt: string;
  tournament: {
    name: string;
    currencySymbol: string;
    totalTeams: number;
    totalPlayers: number;
    soldPlayers: number;
    unsoldPlayers: number;
    availablePlayers: number;
    totalPursePool: number;
    totalPurseSpent: number;
    totalPurseRemaining: number;
  };
  teams: FixtureTeamExport[];
  unsoldPlayers: Array<{
    id: string;
    name: string;
    batch: string;
    category: string;
    basePrice: number;
    status: 'unsold' | 'available' | 'live';
  }>;
}

export function getTeamSquad(teamId: string, players: PlayerProfile[]): PlayerProfile[] {
  return players
    .filter((p) => p.status === 'sold' && p.soldToTeamId === teamId)
    .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0));
}

export function buildFixtureExportPayload(snapshot: AuctionSnapshot): FixtureExportPayload {
  const { settings, teams, players } = snapshot;

  const exportedTeams: FixtureTeamExport[] = teams.map((team) => {
    const squad = getTeamSquad(team.id, players);
    const purseSpent = squad.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
    const purseRemaining = Math.max(0, team.purseTotal - purseSpent);
    return {
      id: team.id,
      name: team.name,
      shortCode: team.shortCode,
      color: team.color,
      ...(team.logo ? { logo: team.logo } : {}),
      purseTotal: team.purseTotal,
      purseSpent,
      purseRemaining,
      maxSquadSize: team.maxSquadSize,
      squadCount: squad.length,
      openSlots: Math.max(0, team.maxSquadSize - squad.length),
      roster: squad.map((p) => ({
        id: p.id,
        name: p.name,
        photo: p.photo,
        batch: p.batch,
        category: p.category,
        ...(p.playingStyle ? { playingStyle: p.playingStyle } : {}),
        ...(p.jerseyNumber ? { jerseyNumber: p.jerseyNumber } : {}),
        ...(p.jerseySize ? { jerseySize: p.jerseySize } : {}),
        basePrice: p.basePrice,
        soldPrice: p.soldPrice || 0,
        lotOrder: p.lotOrder,
        ...(p.notes ? { notes: p.notes } : {}),
      })),
    };
  });

  const soldCount = players.filter((p) => p.status === 'sold').length;
  const unsoldCount = players.filter((p) => p.status === 'unsold').length;
  const availableCount = players.filter((p) => p.status === 'available' || p.status === 'live').length;
  const totalPursePool = teams.reduce((acc, t) => acc + t.purseTotal, 0);
  const totalPurseRemaining = teams.reduce((acc, t) => acc + t.purseRemaining, 0);

  return {
    schemaVersion: 'zbsm-auction-export/v1',
    exportedAt: new Date().toISOString(),
    tournament: {
      name: settings.tournamentName,
      currencySymbol: settings.currencySymbol,
      totalTeams: teams.length,
      totalPlayers: players.filter((p) => p.status !== 'pool').length,
      soldPlayers: soldCount,
      unsoldPlayers: unsoldCount,
      availablePlayers: availableCount,
      totalPursePool,
      totalPurseSpent: Math.max(0, totalPursePool - totalPurseRemaining),
      totalPurseRemaining,
    },
    teams: exportedTeams,
    unsoldPlayers: players
      .filter((p) => p.status === 'unsold' || p.status === 'available' || p.status === 'live')
      .map((p) => ({
        id: p.id,
        name: p.name,
        batch: p.batch,
        category: p.category,
        basePrice: p.basePrice,
        status: p.status === 'unsold' ? 'unsold' : p.status === 'live' ? 'live' : 'available',
      })),
  };
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildTeamsRostersCsv(snapshot: AuctionSnapshot): string {
  const payload = buildFixtureExportPayload(snapshot);
  const headers = [
    'Team ID',
    'Team Name',
    'Short Code',
    'Team Color',
    'Purse Total',
    'Purse Spent',
    'Purse Remaining',
    'Squad Count',
    'Max Squad Size',
    'Player ID',
    'Player Name',
    'Batch',
    'Category',
    'Playing Style',
    'Jersey Number',
    'Jersey Size',
    'Base Price',
    'Sold Price',
    'Lot Order',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const team of payload.teams) {
    if (team.roster.length === 0) {
      rows.push(
        [
          team.id,
          team.name,
          team.shortCode,
          team.color,
          team.purseTotal,
          team.purseSpent,
          team.purseRemaining,
          team.squadCount,
          team.maxSquadSize,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
      continue;
    }

    for (const player of team.roster) {
      rows.push(
        [
          team.id,
          team.name,
          team.shortCode,
          team.color,
          team.purseTotal,
          team.purseSpent,
          team.purseRemaining,
          team.squadCount,
          team.maxSquadSize,
          player.id,
          player.name,
          player.batch,
          player.category,
          player.playingStyle || '',
          player.jerseyNumber || '',
          player.jerseySize || '',
          player.basePrice,
          player.soldPrice,
          player.lotOrder,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function buildTeamsSummaryCsv(snapshot: AuctionSnapshot): string {
  const payload = buildFixtureExportPayload(snapshot);
  const headers = [
    'Team ID',
    'Team Name',
    'Short Code',
    'Team Color',
    'Squad Count',
    'Max Squad Size',
    'Open Slots',
    'Purse Total',
    'Purse Spent',
    'Purse Remaining',
    'Roster Players',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];
  for (const team of payload.teams) {
    rows.push(
      [
        team.id,
        team.name,
        team.shortCode,
        team.color,
        team.squadCount,
        team.maxSquadSize,
        team.openSlots,
        team.purseTotal,
        team.purseSpent,
        team.purseRemaining,
        team.roster.map((p) => `${p.name} (${p.category})`).join('; '),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'auction-export'
  );
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerDataUrlDownload(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const dataUrlCache = new Map<string, string>();

/**
 * Converts local or remote image URLs into Base64 Data URLs so html-to-image / canvas
 * exports never render blank frames or fail due to cross-origin tainting.
 */
export async function resolveImageToDataUrl(src?: string): Promise<string> {
  const clean = (src || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:')) return clean;
  const cached = dataUrlCache.get(clean);
  if (cached) return cached;

  try {
    const res = await fetch(clean, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('FileReader error'));
        reader.readAsDataURL(blob);
      });
      if (dataUrl) {
        dataUrlCache.set(clean, dataUrl);
        return dataUrl;
      }
    }
  } catch {
    // Fallback to anonymous crossOrigin image canvas capture
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load error'));
      el.src = clean;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width || 128;
    canvas.height = img.naturalHeight || img.height || 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      const url = canvas.toDataURL('image/png');
      dataUrlCache.set(clean, url);
      return url;
    }
  } catch {
    // Unreachable external URL; return empty to use crisp initials/shortCode fallback
  }

  return '';
}

/**
 * Waits until every <img> element inside container has finished loading & decoding.
 */
export async function waitForElementImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const currentSrc = img.getAttribute('src') || '';
      if (currentSrc && !currentSrc.startsWith('data:')) {
        const inlined = await resolveImageToDataUrl(currentSrc);
        if (inlined) {
          img.setAttribute('src', inlined);
        }
      }
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 4000);
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => {});
      }
    }),
  );
}

/**
 * High-resolution (pixelRatio: 2) DOM-to-PNG capture using html-to-image after ensuring
 * all images and web fonts have settled.
 */
export async function exportSquadCardDomToPng(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  await waitForElementImages(element);
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#090C12',
    skipFonts: true,
  });
  triggerDataUrlDownload(filename, dataUrl);
}

async function loadImageElement(src?: string): Promise<HTMLImageElement | null> {
  const resolved = await resolveImageToDataUrl(src);
  if (!resolved) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
}

function getPlayerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function downloadTeamSquadCardPng(
  team: Team,
  snapshot: AuctionSnapshot,
): Promise<void> {
  const squad = getTeamSquad(team.id, snapshot.players);
  const currency = snapshot.settings.currencySymbol;
  const purseSpent = squad.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
  const purseRemaining = Math.max(0, team.purseTotal - purseSpent);

  const [teamLogoImg, playerImgs] = await Promise.all([
    loadImageElement(team.logo),
    Promise.all(squad.map((p) => loadImageElement(p.photo))),
  ]);

  const width = 1140;
  const headerHeight = 266;
  const rowHeight = 76;
  const listRows = Math.max(1, squad.length);
  const footerHeight = 88;
  const height = headerHeight + listRows * rowHeight + footerHeight + 76;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Arena dark background
  ctx.fillStyle = '#090C12';
  ctx.fillRect(0, 0, width, height);

  // Top team accent stripe
  ctx.fillStyle = team.color || '#EAB308';
  ctx.fillRect(0, 0, width, 10);

  // Outer card frame
  ctx.fillStyle = '#111622';
  roundRect(ctx, 36, 36, width - 72, height - 72, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Team Logo or Short Code Crest
  if (teamLogoImg) {
    ctx.save();
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.clip();
    ctx.fillStyle = '#090C12';
    ctx.fillRect(68, 68, 86, 86);
    drawCoverImage(ctx, teamLogoImg, 68, 68, 86, 86);
    ctx.restore();
    ctx.strokeStyle = team.color || '#EAB308';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.stroke();
  } else {
    ctx.fillStyle = team.color || '#EAB308';
    roundRect(ctx, 68, 68, 86, 86, 16);
    ctx.fill();
    ctx.fillStyle = '#090C12';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(team.shortCode, 111, 112);
  }

  // Tournament & Team Name
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F59E0B';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${snapshot.settings.tournamentName} · Official Squad Card`, 178, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px "Outfit", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, team.name, 760), 178, 140);

  // 3 Team Financial Summary KPIs
  const kpiY = 182;
  const kpiWidth = (width - 136 - 32) / 3;
  const kpis = [
    { label: 'PURSE SPENT', value: formatCurrency(purseSpent, currency), color: '#FBBF24' },
    { label: 'REMAINING PURSE', value: formatCurrency(purseRemaining, currency), color: '#34D399' },
    { label: 'FINAL SQUAD', value: `${squad.length} / ${team.maxSquadSize}`, color: '#FFFFFF' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 68 + idx * (kpiWidth + 16);
    ctx.fillStyle = '#090C12';
    roundRect(ctx, x, kpiY, kpiWidth, 78, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(kpi.label, x + 18, kpiY + 28);

    ctx.fillStyle = kpi.color;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(kpi.value, x + 18, kpiY + 60);
  });

  // 5-Column Full Player Details Table Header
  const tableStartY = headerHeight + 30;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('#', 76, tableStartY);
  ctx.fillText('PLAYER', 118, tableStartY);
  ctx.fillText('JERSEY', 475, tableStartY);
  ctx.fillText('CATEGORY / STYLE', 625, tableStartY);
  ctx.textAlign = 'right';
  ctx.fillText('SOLD PRICE', width - 76, tableStartY);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(68, tableStartY + 14);
  ctx.lineTo(width - 68, tableStartY + 14);
  ctx.stroke();

  if (squad.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No players acquired yet for this franchise.', width / 2, tableStartY + 64);
    ctx.textAlign = 'left';
  } else {
    squad.forEach((player, i) => {
      const y = tableStartY + 24 + i * rowHeight;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        roundRect(ctx, 68, y, width - 136, rowHeight - 8, 10);
        ctx.fill();
      }

      // Serial No
      ctx.fillStyle = '#64748B';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(String(i + 1).padStart(2, '0'), 76, y + 39);

      // Circular Avatar Photo or Initials
      const avatarX = 118;
      const avatarY = y + 11;
      const avatarSize = 46;
      const pImg = playerImgs[i];
      if (pImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.clip();
        drawCoverImage(ctx, pImg, avatarX, avatarY, avatarSize, avatarSize);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          getPlayerInitials(player.name),
          avatarX + avatarSize / 2,
          avatarY + avatarSize / 2,
        );
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }

      // Player Name
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, player.name, 285), 178, y + 40);

      // Jersey (#Number & Size)
      const jerseyNum = player.jerseyNumber ? `#${player.jerseyNumber}` : '—';
      const jerseySz = player.jerseySize ? ` · ${player.jerseySize}` : '';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(truncateCanvasText(ctx, `${jerseyNum}${jerseySz}`, 135), 475, y + 40);

      // Category / Playing Style
      const primaryMeta = `${player.batch} · ${player.category}`;
      const secondaryStyle = player.playingStyle || player.notes || '';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        truncateCanvasText(ctx, primaryMeta, 290),
        625,
        secondaryStyle ? y + 29 : y + 40,
      );
      if (secondaryStyle) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(truncateCanvasText(ctx, secondaryStyle, 290), 625, y + 49);
      }

      // Sold Price
      ctx.textAlign = 'right';
      ctx.fillStyle = '#34D399';
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(formatCurrency(player.soldPrice || 0, currency), width - 78, y + 40);
      ctx.textAlign = 'left';
    });
  }

  // Footer
  const footerY = height - 58;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Generated ${new Date().toLocaleDateString()} · Ready for Match Fixture Import`,
    68,
    footerY,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(team.shortCode, width - 68, footerY);

  const dataUrl = canvas.toDataURL('image/png');
  triggerDataUrlDownload(
    `${slugifyFilename(team.shortCode)}-${slugifyFilename(team.name)}-official-squad-card.png`,
    dataUrl,
  );
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}
```

## FILE: `src/utils/branding.ts` (102 lines)

```ts
import type { AuctionSettings, PublicBootstrapInfo } from '../types/auction';

export const LEAGUE_BRANDING_STORAGE_KEY = 'league_branding_settings_v1';

export interface LeagueBranding {
  leagueName: string;
  leagueLogo: string;
  cardHeaderTitle: string;
  cardStampText: string;
}

export const DEFAULT_LEAGUE_BRANDING: LeagueBranding = {
  leagueName: 'ZBSM ELITE CUP 2026',
  leagueLogo: '',
  cardHeaderTitle: 'PLAYER PROFILE',
  cardStampText: 'PLAYER CONFIRMED',
};

export function loadStoredLeagueBranding(): LeagueBranding {
  try {
    const raw = window.localStorage.getItem(LEAGUE_BRANDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LEAGUE_BRANDING };
    const parsed = JSON.parse(raw) as Partial<LeagueBranding>;
    return {
      leagueName: String(parsed.leagueName || DEFAULT_LEAGUE_BRANDING.leagueName).trim(),
      leagueLogo: typeof parsed.leagueLogo === 'string' ? parsed.leagueLogo : '',
      cardHeaderTitle: String(
        parsed.cardHeaderTitle || DEFAULT_LEAGUE_BRANDING.cardHeaderTitle,
      ).trim(),
      cardStampText: String(
        parsed.cardStampText || DEFAULT_LEAGUE_BRANDING.cardStampText,
      ).trim(),
    };
  } catch {
    return { ...DEFAULT_LEAGUE_BRANDING };
  }
}

export function saveStoredLeagueBranding(branding: LeagueBranding): void {
  try {
    window.localStorage.setItem(LEAGUE_BRANDING_STORAGE_KEY, JSON.stringify(branding));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resolveLeagueBranding(
  settings?: Partial<AuctionSettings> | null,
  bootstrap?: Partial<PublicBootstrapInfo> | null,
): LeagueBranding {
  const stored = loadStoredLeagueBranding();
  const leagueName = (
    settings?.tournamentName ||
    bootstrap?.tournamentName ||
    stored.leagueName ||
    DEFAULT_LEAGUE_BRANDING.leagueName
  ).trim();
  const leagueLogo =
    settings?.leagueLogo !== undefined
      ? settings.leagueLogo
      : bootstrap?.leagueLogo !== undefined
        ? bootstrap.leagueLogo
        : stored.leagueLogo;
  const cardHeaderTitle = (
    settings?.cardHeaderTitle ||
    bootstrap?.cardHeaderTitle ||
    stored.cardHeaderTitle ||
    DEFAULT_LEAGUE_BRANDING.cardHeaderTitle
  ).trim();
  const cardStampText = (
    settings?.cardStampText ||
    bootstrap?.cardStampText ||
    stored.cardStampText ||
    DEFAULT_LEAGUE_BRANDING.cardStampText
  ).trim();
  return { leagueName, leagueLogo, cardHeaderTitle, cardStampText };
}

export function formatCardRole(category?: string): string {
  const raw = (category || 'ALLROUNDER').trim().toUpperCase();
  if (raw.includes('ALL') && raw.includes('ROUND')) return 'ALLROUNDER';
  if (raw.includes('WICKET') || raw === 'WK') return 'WICKETKEEPER';
  if (raw.includes('BAT')) return 'BATSMAN';
  if (raw.includes('BOWL') || raw.includes('PACE') || raw.includes('SPIN')) return 'BOWLER';
  return raw || 'ALLROUNDER';
}

export function formatCardPlayerId(
  player: { registrationCode?: string; lotOrder?: number; id?: string },
  fallbackIndex?: number,
): string {
  const code = (player.registrationCode || '').trim();
  if (code) {
    return code.startsWith('#') ? code.toUpperCase() : `#${code.toUpperCase()}`;
  }
  const num = player.lotOrder ?? (fallbackIndex !== undefined ? fallbackIndex + 1 : 0);
  if (num > 0) {
    return `#ZBSM${String(num).padStart(2, '0')}`;
  }
  return '#ZBSM01';
}
```

## FILE: `src/utils/firebaseClient.ts` (616 lines)

```ts
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuctionSnapshot } from '../types/auction';
import type { ImportedPlayerDraft } from './playerImporter';
import type { ImportedTeamDraft } from './teamImporter';

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const user = firebaseAuth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToFirebaseAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(firebaseAuth, callback);
}

export async function signInFirebaseWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(firebaseAuth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(firebaseAuth);
}

export interface SavedAuctionArchiveSummary {
  id: string;
  ownerId: string;
  tournamentName: string;
  currencySymbol: string;
  totalTeams: number;
  totalPlayers: number;
  soldPlayers: number;
  totalSpent: number;
  updatedAtLabel: string;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export async function ensureFirebaseUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Your Google account email must be verified to save cloud archives.');
  }
  const userPath = `users/${user.uid}`;
  const userRef = doc(firestoreDb, 'users', user.uid);
  try {
    const existing = await getDoc(userRef);
    const email = (user.email || 'user@zbsm.local').slice(0, 160);
    const displayName = (user.displayName || '').slice(0, 100);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        ...(displayName ? { displayName } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          uid: user.uid,
          email,
          ...(displayName ? { displayName } : {}),
          createdAt: existing.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function computeSnapshotBackupFingerprint(snapshot: AuctionSnapshot): string {
  const teamsKey = snapshot.teams.map((t) => [
    t.id,
    t.name,
    t.shortCode,
    t.color,
    /^https?:\/\//i.test(t.logo || '') ? t.logo : Boolean(t.logo),
    t.purseTotal,
    t.purseRemaining,
    t.maxSquadSize,
    t.managerPin || '',
  ]);
  const playersKey = snapshot.players.map((p) => [
    p.id,
    p.name,
    /^https?:\/\//i.test(p.photo || '') ? p.photo : Boolean(p.photo),
    p.batch,
    p.category,
    p.status,
    p.basePrice,
    p.soldPrice ?? null,
    p.soldToTeamId ?? null,
    p.age ?? null,
    p.jerseyName ?? '',
    p.jerseyNumber ?? '',
    p.jerseySize ?? '',
    p.playingStyle ?? '',
    p.mobileNumber ?? '',
    p.registrationCode ?? '',
    p.registeredAt ?? null,
    p.notes ?? '',
  ]);
  return JSON.stringify({
    name: snapshot.settings.tournamentName,
    currency: snapshot.settings.currencySymbol,
    teams: teamsKey,
    players: playersKey,
  });
}

export async function saveAuctionArchiveToFirestore(
  snapshot: AuctionSnapshot,
  options?: { archiveId?: string; tournamentNameOverride?: string },
): Promise<SavedAuctionArchiveSummary> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to save this auction to Firestore.');
  }
  await ensureFirebaseUserProfile(user);

  const isFixedArchive = Boolean(options?.archiveId);
  const auctionId = sanitizeId(options?.archiveId || `zbsm_${Date.now()}`);
  const archivePath = `users/${user.uid}/auctions/${auctionId}`;
  const archiveRef = doc(firestoreDb, 'users', user.uid, 'auctions', auctionId);

  let existingArchiveCreatedAt: unknown = null;
  const existingTeamCreatedAt = new Map<string, unknown>();
  const existingPlayerCreatedAt = new Map<string, unknown>();

  if (isFixedArchive) {
    try {
      const existingSnap = await getDoc(archiveRef);
      if (existingSnap.exists()) {
        existingArchiveCreatedAt = existingSnap.data().createdAt || null;
        const [tSnap, pSnap] = await Promise.all([
          getDocs(
            query(
              collection(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams'),
              where('ownerId', '==', user.uid),
              limit(100),
            ),
          ),
          getDocs(
            query(
              collection(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players'),
              where('ownerId', '==', user.uid),
              limit(400),
            ),
          ),
        ]);
        tSnap.docs.forEach((d) => existingTeamCreatedAt.set(d.id, d.data().createdAt));
        pSnap.docs.forEach((d) => existingPlayerCreatedAt.set(d.id, d.data().createdAt));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, archivePath);
    }
  }

  const soldPlayers = snapshot.players.filter((p) => p.status === 'sold');
  const totalSpent = soldPlayers.reduce((sum, p) => sum + (p.soldPrice || 0), 0);

  const summaryPayload = {
    ownerId: user.uid,
    tournamentName: (options?.tournamentNameOverride || snapshot.settings.tournamentName || 'ZBSM Live Auction').slice(0, 120),
    currencySymbol: (snapshot.settings.currencySymbol || '৳').slice(0, 4),
    totalTeams: Math.min(100, snapshot.teams.length),
    totalPlayers: Math.min(2000, snapshot.players.length),
    soldPlayers: Math.min(2000, soldPlayers.length),
    totalSpent: Math.max(0, totalSpent),
    createdAt: existingArchiveCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  type BatchOp = {
    kind: 'set' | 'delete';
    ref: ReturnType<typeof doc>;
    data?: Record<string, unknown>;
  };

  const ops: BatchOp[] = [
    {
      kind: 'set',
      ref: archiveRef,
      data: summaryPayload,
    },
  ];

  const teamShortById = new Map<string, string>();
  const keptTeamIds = new Set<string>();
  snapshot.teams.slice(0, 100).forEach((team, idx) => {
    const teamDocId = sanitizeId(team.id || `team_${idx}`);
    keptTeamIds.add(teamDocId);
    teamShortById.set(team.id, team.shortCode);
    const teamData: Record<string, unknown> = {
      ownerId: user.uid,
      auctionId,
      name: (team.name || 'Team').slice(0, 60),
      shortCode: (team.shortCode || 'TM').toUpperCase().slice(0, 4),
      purseTotal: Math.max(0, Math.round(team.purseTotal || 0)),
      purseRemaining: Math.max(0, Math.round(team.purseRemaining || 0)),
      maxSquadSize: Math.min(30, Math.max(1, Math.round(team.maxSquadSize || 15))),
      createdAt: existingTeamCreatedAt.get(teamDocId) || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const trimmedColor = String(team.color || '').trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmedColor)) {
      teamData.color = trimmedColor;
    }
    const trimmedLogo = String(team.logo || '').trim();
    if (/^https?:\/\/.+/i.test(trimmedLogo) && trimmedLogo.length <= 500) {
      teamData.logoUrl = trimmedLogo;
    }
    if (team.managerPin && team.managerPin.trim()) {
      teamData.managerPin = team.managerPin.trim().slice(0, 20);
    }
    ops.push({
      kind: 'set',
      ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams', teamDocId),
      data: teamData,
    });
  });

  const keptPlayerIds = new Set<string>();
  snapshot.players.slice(0, 400).forEach((player, idx) => {
    const playerDocId = sanitizeId(player.id || `plr_${idx}`);
    keptPlayerIds.add(playerDocId);
    const soldToShort = player.soldToTeamId ? teamShortById.get(player.soldToTeamId) : undefined;
    const validStatus = ['pool', 'available', 'live', 'sold', 'unsold'].includes(player.status)
      ? player.status
      : 'available';
    const docData: Record<string, unknown> = {
      ownerId: user.uid,
      auctionId,
      name: (player.name || 'Player').slice(0, 80),
      batch: (player.batch || 'General').slice(0, 40),
      category: (player.category || 'All-Rounder').slice(0, 40),
      status: validStatus,
      basePrice: Math.max(0, Math.round(player.basePrice || 0)),
      createdAt: existingPlayerCreatedAt.get(playerDocId) || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof player.soldPrice === 'number' && Number.isFinite(player.soldPrice)) {
      docData.soldPrice = Math.max(0, Math.round(player.soldPrice));
    }
    if (soldToShort) {
      docData.soldToTeamShort = soldToShort.slice(0, 4);
    }
    const trimmedPhoto = String(player.photo || '').trim();
    if (/^https?:\/\/.+/i.test(trimmedPhoto) && trimmedPhoto.length <= 500) {
      docData.photoUrl = trimmedPhoto;
    }
    if (typeof player.age === 'number' && Number.isFinite(player.age) && player.age >= 8 && player.age <= 99) {
      docData.age = Math.round(player.age);
    }
    if (player.jerseyName && player.jerseyName.trim()) {
      docData.jerseyName = player.jerseyName.trim().slice(0, 40);
    }
    if (player.jerseyNumber && player.jerseyNumber.trim()) {
      docData.jerseyNumber = player.jerseyNumber.trim().slice(0, 10);
    }
    if (player.jerseySize && player.jerseySize.trim()) {
      docData.jerseySize = player.jerseySize.trim().slice(0, 10);
    }
    if (player.playingStyle && player.playingStyle.trim()) {
      docData.playingStyle = player.playingStyle.trim().slice(0, 60);
    }
    if (player.mobileNumber && player.mobileNumber.trim()) {
      docData.mobileNumber = player.mobileNumber.trim().slice(0, 24);
    }
    if (player.registrationCode && player.registrationCode.trim()) {
      docData.registrationCode = player.registrationCode.trim().slice(0, 24);
    }
    if (typeof player.registeredAt === 'number' && Number.isFinite(player.registeredAt) && player.registeredAt >= 0) {
      docData.registeredAt = Math.round(player.registeredAt);
    }
    if (player.notes && player.notes.trim()) {
      docData.notes = player.notes.trim().slice(0, 180);
    }
    ops.push({
      kind: 'set',
      ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players', playerDocId),
      data: docData,
    });
  });

  if (isFixedArchive) {
    existingTeamCreatedAt.forEach((_val, oldTeamId) => {
      if (!keptTeamIds.has(oldTeamId)) {
        ops.push({
          kind: 'delete',
          ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'teams', oldTeamId),
        });
      }
    });
    existingPlayerCreatedAt.forEach((_val, oldPlayerId) => {
      if (!keptPlayerIds.has(oldPlayerId)) {
        ops.push({
          kind: 'delete',
          ref: doc(firestoreDb, 'users', user.uid, 'auctions', auctionId, 'players', oldPlayerId),
        });
      }
    });
  }

  try {
    const chunkSize = 420;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const batch = writeBatch(firestoreDb);
      for (const op of ops.slice(i, i + chunkSize)) {
        if (op.kind === 'delete') {
          batch.delete(op.ref);
        } else if (op.data) {
          batch.set(op.ref, op.data);
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, archivePath);
  }

  return {
    id: auctionId,
    ownerId: user.uid,
    tournamentName: summaryPayload.tournamentName,
    currencySymbol: summaryPayload.currencySymbol,
    totalTeams: summaryPayload.totalTeams,
    totalPlayers: summaryPayload.totalPlayers,
    soldPlayers: summaryPayload.soldPlayers,
    totalSpent: summaryPayload.totalSpent,
    updatedAtLabel: new Date().toLocaleString(),
  };
}

export async function listSavedAuctionArchives(): Promise<SavedAuctionArchiveSummary[]> {
  const user = firebaseAuth.currentUser;
  if (!user) return [];
  const path = `users/${user.uid}/auctions`;
  try {
    const q = query(
      collection(firestoreDb, 'users', user.uid, 'auctions'),
      where('ownerId', '==', user.uid),
      limit(25),
    );
    const snap = await getDocs(q);
    const rows: Array<SavedAuctionArchiveSummary & { ts: number }> = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawUpdated = data.updatedAt as { toMillis?: () => number; toDate?: () => Date } | undefined;
      const ms = rawUpdated?.toMillis ? rawUpdated.toMillis() : 0;
      const label = rawUpdated?.toDate ? rawUpdated.toDate().toLocaleString() : 'Saved';
      return {
        id: d.id,
        ownerId: String(data.ownerId || user.uid),
        tournamentName: String(data.tournamentName || 'ZBSM Auction'),
        currencySymbol: String(data.currencySymbol || '৳'),
        totalTeams: Number(data.totalTeams || 0),
        totalPlayers: Number(data.totalPlayers || 0),
        soldPlayers: Number(data.soldPlayers || 0),
        totalSpent: Number(data.totalSpent || 0),
        updatedAtLabel: label,
        ts: ms,
      };
    });
    rows.sort((a, b) => b.ts - a.ts);
    return rows.map(({ ts: _ts, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface RestoredArchiveTeam extends ImportedTeamDraft {
  id?: string;
}

export interface RestoredArchivePlayer extends ImportedPlayerDraft {
  id?: string;
  status?: 'pool' | 'available' | 'live' | 'sold' | 'unsold';
  soldPrice?: number;
  soldToTeamId?: string;
  soldToTeamShort?: string;
}

export async function loadSavedAuctionArchivePayload(auctionId: string): Promise<{
  players: RestoredArchivePlayer[];
  teams: RestoredArchiveTeam[];
}> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to load Firestore archives.');
  }
  const cleanAuctionId = sanitizeId(auctionId);
  const teamsPath = `users/${user.uid}/auctions/${cleanAuctionId}/teams`;
  const playersPath = `users/${user.uid}/auctions/${cleanAuctionId}/players`;

  let teams: RestoredArchiveTeam[] = [];
  let players: RestoredArchivePlayer[] = [];
  const teamIdByShort = new Map<string, string>();

  try {
    const tQuery = query(
      collection(firestoreDb, 'users', user.uid, 'auctions', cleanAuctionId, 'teams'),
      where('ownerId', '==', user.uid),
      limit(100),
    );
    const tSnap = await getDocs(tQuery);
    const palette = ['#EAB308', '#3B82F6', '#10B981', '#F43F5E', '#8B5CF6', '#F97316'];
    teams = tSnap.docs.map((d, idx) => {
      const data = d.data() as Record<string, unknown>;
      const shortCode = String(data.shortCode || 'TM').toUpperCase().slice(0, 4);
      teamIdByShort.set(shortCode, d.id);
      return {
        id: d.id,
        name: String(data.name || `Team ${idx + 1}`),
        shortCode,
        color:
          typeof data.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(data.color)
            ? data.color
            : palette[idx % palette.length],
        logo:
          typeof data.logoUrl === 'string' && /^https?:\/\/.+/i.test(data.logoUrl)
            ? data.logoUrl
            : '',
        purseTotal: Number(data.purseTotal || 50000),
        maxSquadSize: Number(data.maxSquadSize || 15),
        ...(typeof data.managerPin === 'string' && data.managerPin.trim()
          ? { managerPin: data.managerPin.trim().slice(0, 20) }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, teamsPath);
  }

  try {
    const pQuery = query(
      collection(firestoreDb, 'users', user.uid, 'auctions', cleanAuctionId, 'players'),
      where('ownerId', '==', user.uid),
      limit(400),
    );
    const pSnap = await getDocs(pQuery);
    players = pSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawStatus = String(data.status || 'available');
      const status: RestoredArchivePlayer['status'] = [
        'pool',
        'available',
        'live',
        'sold',
        'unsold',
      ].includes(rawStatus)
        ? (rawStatus as RestoredArchivePlayer['status'])
        : 'available';
      const soldToTeamShort = data.soldToTeamShort
        ? String(data.soldToTeamShort).toUpperCase().slice(0, 4)
        : undefined;
      const soldPrice =
        typeof data.soldPrice === 'number' && Number.isFinite(data.soldPrice)
          ? Math.max(0, Math.round(data.soldPrice))
          : undefined;
      const soldToTeamId =
        soldToTeamShort ? teamIdByShort.get(soldToTeamShort) : undefined;
      return {
        id: d.id,
        name: String(data.name || 'Player'),
        photo: typeof data.photoUrl === 'string' && /^https?:\/\/.+/i.test(data.photoUrl) ? data.photoUrl : '',
        batch: String(data.batch || 'General'),
        category: String(data.category || 'All-Rounder'),
        basePrice: Number(data.basePrice || 1000),
        status: status === 'sold' && !soldToTeamId ? 'available' : status,
        ...(status === 'sold' && soldToTeamId
          ? { soldPrice: soldPrice ?? 0, soldToTeamId, soldToTeamShort }
          : {}),
        ...(typeof data.age === 'number' && Number.isFinite(data.age) && data.age >= 8 && data.age <= 99
          ? { age: Math.round(data.age) }
          : {}),
        ...(typeof data.jerseyName === 'string' && data.jerseyName.trim()
          ? { jerseyName: data.jerseyName.trim().slice(0, 40) }
          : {}),
        ...(typeof data.jerseyNumber === 'string' && data.jerseyNumber.trim()
          ? { jerseyNumber: data.jerseyNumber.trim().slice(0, 10) }
          : {}),
        ...(typeof data.jerseySize === 'string' && data.jerseySize.trim()
          ? { jerseySize: data.jerseySize.trim().slice(0, 10) }
          : {}),
        ...(typeof data.playingStyle === 'string' && data.playingStyle.trim()
          ? { playingStyle: data.playingStyle.trim().slice(0, 60) }
          : {}),
        ...(typeof data.mobileNumber === 'string' && data.mobileNumber.trim()
          ? { mobileNumber: data.mobileNumber.trim().slice(0, 24) }
          : {}),
        ...(typeof data.registrationCode === 'string' && data.registrationCode.trim()
          ? { registrationCode: data.registrationCode.trim().slice(0, 24) }
          : {}),
        ...(typeof data.registeredAt === 'number' && Number.isFinite(data.registeredAt) && data.registeredAt >= 0
          ? { registeredAt: Math.round(data.registeredAt) }
          : {}),
        ...(typeof data.notes === 'string' && data.notes.trim()
          ? { notes: data.notes.trim().slice(0, 180) }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, playersPath);
  }

  return { players, teams };
}

export async function deleteSavedAuctionArchive(auctionId: string): Promise<void> {
  const user = firebaseAuth.currentUser;
  if (!user) return;
  const cleanId = sanitizeId(auctionId);
  const path = `users/${user.uid}/auctions/${cleanId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', user.uid, 'auctions', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
```

## FILE: `src/utils/googleDriveClient.ts` (200 lines)

```ts
import { matrixToCsvText } from './teamImporter';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetTabInfo {
  sheetId: number;
  title: string;
}

export class WorkspaceAuthExpiredError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceAuthExpiredError';
  }
}

export async function workspaceProxyFetch(
  accessToken: string,
  url: string,
  options?: { method?: 'GET' | 'POST'; payload?: unknown },
): Promise<Response> {
  return fetch('/api/workspace/proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      url,
      method: options?.method ?? 'GET',
      ...(options?.payload !== undefined ? { payload: options.payload } : {}),
    }),
  });
}

const SPREADSHEET_MIME = 'application/vnd.google-apps.spreadsheet';

export function isGoogleSpreadsheetMime(mimeType: string): boolean {
  return mimeType === SPREADSHEET_MIME;
}

export async function listDriveImportFiles(
  accessToken: string,
  searchQuery = '',
): Promise<DriveFileItem[]> {
  const mimeConditions = [
    `mimeType='${SPREADSHEET_MIME}'`,
    "mimeType='text/csv'",
    "mimeType='application/csv'",
    "mimeType='application/json'",
    "name contains '.csv'",
    "name contains '.json'",
  ];

  const baseFilter = `trashed=false and (${mimeConditions.join(' or ')})`;
  const cleanSearch = searchQuery.trim().replace(/'/g, "\\'");
  const fullQuery = cleanSearch
    ? `${baseFilter} and name contains '${cleanSearch}'`
    : baseFilter;

  const params = new URLSearchParams({
    q: fullQuery,
    pageSize: '30',
    orderBy: 'modifiedTime desc',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
  });

  const res = await workspaceProxyFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive request failed (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return (data.files ?? []).filter((f) => {
    const lower = f.name.toLowerCase();
    return (
      !lower.endsWith('.docx') &&
      !lower.endsWith('.doc') &&
      !lower.endsWith('.pdf') &&
      f.mimeType !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
      f.mimeType !== 'application/msword'
    );
  });
}

export async function fetchSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string,
): Promise<{ title: string; tabs: SpreadsheetTabInfo[] }> {
  const params = new URLSearchParams({
    fields: 'properties.title,sheets(properties(sheetId,title))',
  });

  const res = await workspaceProxyFetch(
    accessToken,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Could not inspect Google Sheet tabs (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };

  const tabs: SpreadsheetTabInfo[] = (data.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? '',
    }))
    .filter((t) => Boolean(t.title));

  return {
    title: data.properties?.title ?? 'Spreadsheet',
    tabs,
  };
}

export async function fetchSpreadsheetTabAsCsv(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
): Promise<string> {
  const range = encodeURIComponent(`'${sheetTitle.replace(/'/g, "''")}'`);
  const res = await workspaceProxyFetch(
    accessToken,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to read sheet "${sheetTitle}" (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values ?? [];
  if (rows.length === 0) {
    throw new Error(`Sheet tab "${sheetTitle}" is empty.`);
  }
  return matrixToCsvText(rows);
}

export async function fetchDriveRawFileText(
  accessToken: string,
  file: DriveFileItem,
): Promise<string> {
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    lower.endsWith('.pdf') ||
    file.mimeType === 'application/vnd.google-apps.document'
  ) {
    throw new Error(
      `"${file.name}" is a document/PDF file. Please pick a Google Sheet, .CSV, or .JSON roster file.`,
    );
  }

  const url = isGoogleSpreadsheetMime(file.mimeType)
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;

  const res = await workspaceProxyFetch(accessToken, url);

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to read "${file.name}" (${res.status}). ${errText.slice(0, 140)}`);
  }

  return res.text();
}
```

## FILE: `src/utils/googleWorkspaceAuth.ts` (87 lines)

```ts
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { firebaseAuth } from './firebaseClient';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.spaces.create',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.messages.create',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.profile.photos',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/meetings.space.readonly',
] as const;

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

// Strict in-memory caching for the Workspace OAuth access token (never localStorage/sessionStorage).
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initGoogleWorkspaceAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) {
  return onAuthStateChanged(firebaseAuth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(firebaseAuth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Workspace access token. Please try signing in again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getWorkspaceAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearWorkspaceAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogleWorkspace(): Promise<void> {
  cachedAccessToken = null;
  await firebaseAuth.signOut();
}

export function getGoogleAuthUser(): User | null {
  return firebaseAuth.currentUser;
}
```

## FILE: `src/utils/googleWorkspaceServices.ts` (311 lines)

```ts
import firebaseConfig from '../../firebase-applet-config.json';
import {
  WorkspaceAuthExpiredError,
  workspaceProxyFetch,
  type DriveFileItem,
} from './googleDriveClient';
import type { ImportedPlayerDraft } from './playerImporter';

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
}

export interface ChatSpaceItem {
  name: string;
  displayName?: string;
  spaceType?: string;
}

export interface CreatedCalendarEvent {
  id: string;
  summary: string;
  htmlLink?: string;
}

export interface CreatedMeetSpace {
  name: string;
  meetingUri: string;
  meetingCode?: string;
}

declare global {
  interface Window {
    gapi?: {
      load: (api: string, opts: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker?: {
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown;
          setOAuthToken: (token: string) => unknown;
          setCallback: (cb: (data: { action: string; docs?: Array<{ id: string; name: string; mimeType: string }> }) => void) => unknown;
          setOrigin: (origin: string) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
        ViewId: {
          DOCS: unknown;
          SPREADSHEETS: unknown;
        };
        Action: {
          PICKED: string;
          CANCEL: string;
        };
      };
    };
  }
}

let pickerLoaderPromise: Promise<void> | null = null;

function ensureGooglePickerLoaded(): Promise<void> {
  if (window.google?.picker) {
    return Promise.resolve();
  }
  if (pickerLoaderPromise) return pickerLoaderPromise;

  pickerLoaderPromise = new Promise<void>((resolve, reject) => {
    const loadPickerModule = () => {
      if (!window.gapi) {
        reject(new Error('Google Picker loader unavailable.'));
        return;
      }
      window.gapi.load('picker', {
        callback: () => resolve(),
        onerror: () => reject(new Error('Failed to load Google Picker library.')),
      });
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://apis.google.com/js/api.js"]',
    );
    if (existing) {
      if (window.gapi) {
        loadPickerModule();
      } else {
        existing.addEventListener('load', loadPickerModule, { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Google API script.')), {
          once: true,
        });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.onload = loadPickerModule;
    script.onerror = () => reject(new Error('Failed to load Google API script.'));
    document.head.appendChild(script);
  });

  return pickerLoaderPromise;
}

export async function openGoogleDrivePicker(accessToken: string): Promise<DriveFileItem | null> {
  await ensureGooglePickerLoaded();
  const pickerApi = window.google?.picker;
  if (!pickerApi) {
    throw new Error('Google Picker failed to initialize.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  return new Promise<DriveFileItem | null>((resolve) => {
    const builder = new pickerApi.PickerBuilder();
    const configured = builder.addView(pickerApi.ViewId.DOCS) as typeof builder;
    configured.setOAuthToken(accessToken);
    configured.setOrigin(pickerOrigin);
    configured.setCallback((data) => {
      if (data.action === pickerApi.Action.PICKED && data.docs && data.docs.length > 0) {
        const picked = data.docs[0];
        resolve({
          id: picked.id,
          name: picked.name,
          mimeType: picked.mimeType,
        });
      } else if (data.action === pickerApi.Action.CANCEL) {
        resolve(null);
      }
    });
    const picker = configured.build();
    picker.setVisible(true);
  });
}

export async function listClassroomCourses(accessToken: string): Promise<ClassroomCourse[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&pageSize=25',
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Classroom courses lookup failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    courses?: Array<{ id?: string; name?: string; section?: string }>;
  };
  return (data.courses ?? [])
    .filter((c) => Boolean(c.id && c.name))
    .map((c) => ({
      id: c.id!,
      name: c.name!,
      section: c.section,
    }));
}

export async function importClassroomRosterAsPlayers(
  accessToken: string,
  course: ClassroomCourse,
  defaultBasePrice = 1500,
): Promise<ImportedPlayerDraft[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(course.id)}/students?pageSize=100`,
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Classroom student roster failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    students?: Array<{
      profile?: {
        name?: { fullName?: string };
        photoUrl?: string;
      };
    }>;
  };
  const students = data.students ?? [];
  return students
    .map((s) => {
      const fullName = s.profile?.name?.fullName?.trim();
      if (!fullName) return null;
      const rawPhoto = s.profile?.photoUrl || '';
      const photo = rawPhoto.startsWith('//') ? `https:${rawPhoto}` : rawPhoto;
      return {
        name: fullName,
        photo,
        batch: (course.section || course.name || 'Classroom').slice(0, 40),
        category: 'All-Rounder',
        basePrice: defaultBasePrice,
      } satisfies ImportedPlayerDraft;
    })
    .filter((p): p is ImportedPlayerDraft => p !== null);
}

export async function createAuctionMeetSpace(accessToken: string): Promise<CreatedMeetSpace> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://meet.googleapis.com/v2/spaces',
    { method: 'POST', payload: {} },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Meet space creation failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    name?: string;
    meetingUri?: string;
    meetingCode?: string;
  };
  if (!data.meetingUri) {
    throw new Error('Google Meet did not return a meeting URL.');
  }
  return {
    name: data.name || 'Meeting Space',
    meetingUri: data.meetingUri,
    meetingCode: data.meetingCode,
  };
}

export async function createAuctionCalendarEvent(
  accessToken: string,
  params: {
    summary: string;
    description: string;
    startIso: string;
    endIso: string;
    location?: string;
  },
): Promise<CreatedCalendarEvent> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      payload: {
        summary: params.summary,
        description: params.description,
        location: params.location || undefined,
        start: { dateTime: params.startIso },
        end: { dateTime: params.endIso },
      },
    },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Calendar event creation failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    id?: string;
    summary?: string;
    htmlLink?: string;
  };
  return {
    id: data.id || 'event',
    summary: data.summary || params.summary,
    htmlLink: data.htmlLink,
  };
}

export const CHAT_APP_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

export async function listChatSpaces(accessToken: string): Promise<ChatSpaceItem[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://chat.googleapis.com/v1/spaces?pageSize=20',
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (res.status === 404) {
    throw new Error(
      'Google Chat app not found. Google Chat requires a Business/Enterprise Workspace account and Chat API configuration in Google Cloud Console.',
    );
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Chat spaces lookup failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as { spaces?: ChatSpaceItem[] };
  return data.spaces ?? [];
}

export async function postAuctionChatMessage(
  accessToken: string,
  spaceName: string,
  text: string,
): Promise<void> {
  const res = await workspaceProxyFetch(
    accessToken,
    `https://chat.googleapis.com/v1/${spaceName}/messages`,
    { method: 'POST', payload: { text } },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (res.status === 404) {
    throw new Error(
      'Google Chat app not found. Google Chat requires a Business/Enterprise Workspace account and Chat API configuration in Google Cloud Console.',
    );
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Chat send failed (${res.status}). ${errText.slice(0, 140)}`);
  }
}
```

## FILE: `src/utils/imageUpload.ts` (52 lines)

```ts
export async function readImageFileAsDataUrl(
  file: File,
  maxDimension = 320,
  quality = 0.82,
  forceJpeg = false,
): Promise<string> {
  const isImageExt = /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name || '');
  if (!file.type.startsWith('image/') && !isImageExt) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  // Resize/compress via offscreen canvas to keep real-time sync fast
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    image.src = rawDataUrl;
  });

  const largest = Math.max(img.width, img.height);
  const scale = largest > maxDimension ? maxDimension / largest : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  if (forceJpeg) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Preserve transparency for PNG/WebP logos when not forcing JPEG
  const usePng = !forceJpeg && (file.type === 'image/png' || file.type === 'image/webp');
  let output = usePng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
  if (output.length > (forceJpeg ? 95000 : 320000)) {
    output = canvas.toDataURL('image/jpeg', 0.68);
  }
  return output;
}
```

## FILE: `src/utils/playerImporter.ts` (286 lines)

```ts
import { normalizeDriveImageUrl } from './teamImporter';

export interface ImportedPlayerDraft {
  name: string;
  photo: string;
  batch: string;
  category: string;
  basePrice: number;
  jerseyNumber?: string;
  jerseyName?: string;
  jerseySize?: string;
  age?: number;
  playingStyle?: string;
  mobileNumber?: string;
  registrationCode?: string;
  registeredAt?: number;
  notes?: string;
  warning?: string;
}

export interface ImportParseResult {
  players: ImportedPlayerDraft[];
  warnings: string[];
  format: 'json' | 'csv';
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parsePrice(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  const cleaned = String(raw ?? '')
    .replace(/[^0-9.]/g, '')
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 1000;
}

function mapObjectRecord(record: Record<string, unknown>, rowIndex: number): ImportedPlayerDraft | null {
  const byKey = new Map<string, unknown>();
  for (const [k, v] of Object.entries(record)) {
    byKey.set(normalizeHeader(k), v);
  }

  const pick = (aliases: string[]): string => {
    for (const alias of aliases) {
      const val = byKey.get(alias);
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val).trim();
      }
    }
    return '';
  };

  const name = pick(['name', 'fullname', 'playername', 'player', 'applicantname', 'studentname']);
  if (!name) return null;

  const rawPhoto = pick(['photo', 'photourl', 'image', 'imageurl', 'avatar', 'picture', 'img']);
  const photo = normalizeDriveImageUrl(rawPhoto);
  const batch = pick(['batch', 'year', 'sscbatch', 'hscbatch', 'group', 'session', 'department']) || 'General';
  const category = pick(['category', 'role', 'position', 'specialty', 'playertype', 'skill']) || 'All-Rounder';
  const rawPrice = pick(['baseprice', 'price', 'startingprice', 'minbid', 'base', 'baseamount']);
  const basePrice = rawPrice ? parsePrice(rawPrice) : 1000;
  const jerseyNumber = pick(['jersey', 'jerseynumber', 'number', 'kitnumber']) || undefined;
  const jerseyName = pick(['jerseyname', 'nameonjersey', 'kitname', 'backname', 'shirtname']) || undefined;
  const jerseySize = pick(['jerseysize', 'size', 'kitsize', 'shirtsize']) || undefined;
  const rawAge = pick(['age', 'playerage', 'years']);
  const parsedAge = rawAge ? Math.round(Number(rawAge.replace(/[^0-9.]/g, ''))) : NaN;
  const age = Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99 ? parsedAge : undefined;
  const playingStyle = pick(['playingstyle', 'style', 'battingstyle', 'bowlingstyle']) || undefined;
  const mobileNumber = pick(['mobilenumber', 'mobile', 'phone', 'phonenumber', 'contact', 'whatsapp']) || undefined;
  const registrationCode = pick(['registrationcode', 'regcode', 'refcode', 'entryid']) || undefined;
  const rawRegisteredAt = pick(['registeredat', 'registrationdate']);
  const parsedRegTs = rawRegisteredAt ? Number(rawRegisteredAt) : NaN;
  const registeredAt = Number.isFinite(parsedRegTs) && parsedRegTs > 0 ? parsedRegTs : undefined;
  const notes = pick(['notes', 'bio', 'description', 'remarks', 'stats']) || undefined;

  let warning: string | undefined;
  if (!rawPrice) {
    warning = `Row ${rowIndex}: Base price missing, defaulted to 1,000.`;
  }

  return {
    name,
    photo,
    batch,
    category,
    basePrice,
    jerseyNumber,
    jerseyName,
    jerseySize,
    age,
    playingStyle,
    mobileNumber,
    registrationCode,
    registeredAt,
    notes,
    warning,
  };
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

export function parseRegistrationPayload(input: string, hintFilename?: string): ImportParseResult {
  const trimmed = input.trim().replace(/^\uFEFF/, '');
  if (!trimmed) {
    throw new Error('Input is empty. Paste JSON/CSV data or upload a file.');
  }

  const looksJson =
    hintFilename?.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('[') ||
    trimmed.startsWith('{');

  if (looksJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('Invalid JSON syntax. Verify brackets, quotes, and commas.');
    }

    let list: unknown[] = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const candidate = obj.players || obj.data || obj.registrations || obj.items;
      if (Array.isArray(candidate)) {
        list = candidate;
      }
    }

    if (list.length === 0) {
      throw new Error('JSON must contain an array of player objects (or a "players" array).');
    }

    const players: ImportedPlayerDraft[] = [];
    const warnings: string[] = [];
    list.forEach((entry, idx) => {
      if (entry && typeof entry === 'object') {
        const mapped = mapObjectRecord(entry as Record<string, unknown>, idx + 1);
        if (mapped) {
          players.push(mapped);
          if (mapped.warning) warnings.push(mapped.warning);
        } else {
          warnings.push(`Row ${idx + 1}: Skipped because "name" field was empty.`);
        }
      }
    });

    if (players.length === 0) {
      throw new Error('No valid player records found in JSON.');
    }
    return { players, warnings, format: 'json' };
  }

  // CSV parsing path
  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    throw new Error('CSV must include a header row and at least one player row.');
  }

  const headers = matrix[0];
  const players: ImportedPlayerDraft[] = [];
  const warnings: string[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      obj[h] = cells[cIdx] ?? '';
    });
    const mapped = mapObjectRecord(obj, r);
    if (mapped) {
      players.push(mapped);
      if (mapped.warning) warnings.push(mapped.warning);
    } else {
      warnings.push(`Row ${r}: Skipped because player name is missing.`);
    }
  }

  if (players.length === 0) {
    throw new Error('No valid player rows found in CSV. Ensure a "name" column exists.');
  }

  return { players, warnings, format: 'csv' };
}

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      name: 'Ashraful Karim',
      photo: '/src/assets/images/player_portrait_opener_1797490277067.jpg',
      batch: "Batch '18",
      category: 'Opening Batsman',
      basePrice: 3000,
      jerseyNumber: '07',
      notes: 'Registered via External ZBSM Form #104',
    },
    {
      name: 'Tariqul Islam',
      photo: '/src/assets/images/player_portrait_bowler_1797490277593.jpg',
      batch: "Batch '20",
      category: 'Fast Bowler',
      basePrice: 2500,
      jerseyNumber: '99',
      notes: 'Registered via External ZBSM Form #108',
    },
    {
      name: 'Rashedul Haque',
      photo: '/src/assets/images/player_portrait_allrounder_1797490278099.jpg',
      batch: "Batch '19",
      category: 'All-Rounder',
      basePrice: 3500,
      jerseyNumber: '12',
      notes: 'Registered via External ZBSM Form #115',
    },
    {
      name: 'Mahmudul Hasan',
      photo: '/src/assets/images/player_portrait_keeper_1797490278243.jpg',
      batch: "Batch '21",
      category: 'Wicketkeeper',
      basePrice: 2000,
      jerseyNumber: '18',
      notes: 'Registered via External ZBSM Form #121',
    },
  ],
  null,
  2,
);

export const SAMPLE_CSV_TEMPLATE = [
  'name,photo,batch,category,basePrice,jerseyNumber,notes',
  'Ashraful Karim,/src/assets/images/player_portrait_opener_1797490277067.jpg,Batch \'18,Opening Batsman,3000,07,Top order powerplay batter',
  'Tariqul Islam,/src/assets/images/player_portrait_bowler_1797490277593.jpg,Batch \'20,Fast Bowler,2500,99,Right-arm express pace',
  'Rashedul Haque,/src/assets/images/player_portrait_allrounder_1797490278099.jpg,Batch \'19,All-Rounder,3500,12,Middle order finisher',
  'Mahmudul Hasan,/src/assets/images/player_portrait_keeper_1797490278243.jpg,Batch \'21,Wicketkeeper,2000,18,Agile keeper & anchor',
].join('\n');
```

## FILE: `src/utils/registrationPdfExporter.ts` (252 lines)

```ts
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { PlayerProfile } from '../types/auction';
import { formatCurrency } from '../types/auction';
import { resolveImageToDataUrl, slugifyFilename } from './auctionExporter';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRegistrationDate(timestamp?: number): string {
  const date = timestamp ? new Date(timestamp) : new Date();
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Waits until every <img> inside `container` finishes loading (`img.complete`)
 * and decodes so exported PDF sheets never show blank player photos.
 */
export async function waitForImagesLoaded(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const onDone = () => {
            img.removeEventListener('load', onDone);
            img.removeEventListener('error', onDone);
            resolve();
          };
          img.addEventListener('load', onDone, { once: true });
          img.addEventListener('error', onDone, { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Image decode can fail for broken external URLs; proceed safely
        }
      }
    }),
  );
  // Give the browser one frame to paint decoded bitmaps before capture
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

/**
 * Renders any DOM element into a crisp A4 PDF download (multi-page automatically supported).
 */
export async function exportElementToA4Pdf(
  element: HTMLElement,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  await waitForImagesLoaded(element);

  const pngDataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: '#FFFFFF',
    skipFonts: true,
  });

  const img = new Image();
  img.src = pngDataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load rendered sheet image for PDF export.'));
  });

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const usableWidth = pageWidth - margin * 2;
  const imgHeightMm = (img.height * usableWidth) / img.width;

  let remainingHeight = imgHeightMm;
  let positionY = margin;

  pdf.addImage(pngDataUrl, 'PNG', margin, positionY, usableWidth, imgHeightMm, undefined, 'FAST');
  remainingHeight -= pageHeight - margin * 2;

  while (remainingHeight > 1) {
    pdf.addPage('a4', orientation);
    positionY = margin - (imgHeightMm - remainingHeight);
    pdf.addImage(pngDataUrl, 'PNG', margin, positionY, usableWidth, imgHeightMm, undefined, 'FAST');
    remainingHeight -= pageHeight - margin * 2;
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/**
 * Exports a complete official A4 Registered Players Roster PDF with embedded photos,
 * age, category, jersey size/name/number, confirmation mobile number, and status.
 */
export async function exportAllRegisteredPlayersPdf(
  players: PlayerProfile[],
  tournamentName: string,
  currencySymbol: string,
): Promise<void> {
  // Resolve all player photos to embedded Base64 Data URLs first
  const photoMap = new Map<string, string>();
  await Promise.all(
    players.map(async (p) => {
      if (!p.photo) return;
      const dataUrl = await resolveImageToDataUrl(p.photo);
      if (dataUrl) photoMap.set(p.id, dataUrl);
    }),
  );

  const exportDate = formatRegistrationDate(Date.now());
  const approvedCount = players.filter((p) => p.status !== 'pool').length;
  const pendingCount = players.filter((p) => p.status === 'pool').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;

  const wrapper = document.createElement('div');
  wrapper.setAttribute('aria-hidden', 'true');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '1120px';
  wrapper.style.background = '#FFFFFF';
  wrapper.style.color = '#0F172A';
  wrapper.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';
  wrapper.style.padding = '32px';
  wrapper.style.boxSizing = 'border-box';

  const rowsHtml = players
    .map((p, idx) => {
      const resolvedPhoto = photoMap.get(p.id);
      const photoHtml = resolvedPhoto
        ? `<img src="${escapeHtml(resolvedPhoto)}" alt="${escapeHtml(p.name)}" style="width:42px;height:42px;border-radius:8px;object-fit:cover;border:1px solid #CBD5E1;display:block;" />`
        : `<div style="width:42px;height:42px;border-radius:8px;background:#0F172A;color:#F59E0B;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;">${escapeHtml(getInitials(p.name))}</div>`;

      const statusLabel =
        p.status === 'sold'
          ? `SOLD (${formatCurrency(p.soldPrice || 0, currencySymbol)})`
          : p.status === 'unsold'
            ? 'UNSOLD'
            : p.status === 'live'
              ? 'LIVE'
              : p.status === 'available'
                ? 'APPROVED'
                : 'PENDING';
      const statusColor =
        p.status === 'sold'
          ? '#047857'
          : p.status === 'unsold'
            ? '#B91C1C'
            : p.status === 'available' || p.status === 'live'
              ? '#1D4ED8'
              : '#B45309';

      const jerseyParts = [
        p.jerseyNumber ? `#${p.jerseyNumber}` : '—',
        p.jerseySize ? p.jerseySize : '—',
      ].join(' / ');

      const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';

      return `
        <tr style="background:${bg};border-bottom:1px solid #E2E8F0;vertical-align:middle;">
          <td style="padding:8px 6px;font-size:11px;color:#475569;font-weight:600;text-align:center;">${idx + 1}</td>
          <td style="padding:8px 6px;">${photoHtml}</td>
          <td style="padding:8px 8px;">
            <div style="font-size:12px;font-weight:700;color:#0F172A;">${escapeHtml(p.name)}</div>
            <div style="font-size:10px;color:#64748B;margin-top:2px;">
              ${escapeHtml(p.batch || 'General')}${p.registrationCode ? ` · ${escapeHtml(p.registrationCode)}` : ''}${p.registeredAt ? ` · ${escapeHtml(formatRegistrationDate(p.registeredAt))}` : ''}
            </div>
          </td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;text-align:center;">${p.age ?? '—'}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-weight:600;">${escapeHtml(p.category)}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-family:monospace;">${escapeHtml(jerseyParts)}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;">${escapeHtml(p.jerseyName || '—')}</td>
          <td style="padding:8px 6px;font-size:11px;color:#0F172A;font-family:monospace;">${escapeHtml(p.mobileNumber || '—')}</td>
          <td style="padding:8px 6px;font-size:10px;font-weight:700;color:${statusColor};text-align:center;">${escapeHtml(statusLabel)}</td>
        </tr>
      `;
    })
    .join('');

  wrapper.innerHTML = `
    <div style="border-bottom:3px solid #D97706;padding-bottom:16px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;">
      <div>
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#D97706;text-transform:uppercase;">Official Registered Players Sheet</div>
        <div style="font-size:24px;font-weight:800;color:#0F172A;margin-top:4px;">${escapeHtml(tournamentName)}</div>
      </div>
      <div style="text-align:right;font-size:11px;color:#475569;">
        <div><strong>Generated:</strong> ${escapeHtml(exportDate)}</div>
        <div style="margin-top:3px;"><strong>Total:</strong> ${players.length} · <strong>Approved:</strong> ${approvedCount} · <strong>Pending:</strong> ${pendingCount} · <strong>Sold:</strong> ${soldCount}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;border:1px solid #CBD5E1;">
      <thead>
        <tr style="background:#0F172A;color:#FFFFFF;font-size:11px;text-align:left;">
          <th style="padding:10px 6px;text-align:center;width:36px;">#</th>
          <th style="padding:10px 6px;width:58px;">Photo</th>
          <th style="padding:10px 8px;">Player Name &amp; Ref</th>
          <th style="padding:10px 6px;text-align:center;width:46px;">Age</th>
          <th style="padding:10px 6px;width:120px;">Category</th>
          <th style="padding:10px 6px;width:88px;">Jersey # / Size</th>
          <th style="padding:10px 6px;width:110px;">Jersey Name</th>
          <th style="padding:10px 6px;width:115px;">Mobile</th>
          <th style="padding:10px 6px;text-align:center;width:100px;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div style="margin-top:16px;display:flex;justify-content:space-between;font-size:10px;color:#64748B;">
      <span>Official A4 Registration Roster Export — ${escapeHtml(tournamentName)}</span>
      <span>Verified Host Admin Copy</span>
    </div>
  `;

  document.body.appendChild(wrapper);
  try {
    const filename = `${slugifyFilename(tournamentName)}-all-registered-players-${new Date().toISOString().slice(0, 10)}.pdf`;
    await exportElementToA4Pdf(wrapper, filename, 'landscape');
  } finally {
    wrapper.remove();
  }
}
```

## FILE: `src/utils/soundEffects.ts` (79 lines)

```ts
export type AuctionSoundEffect = 'bid' | 'sold' | 'unsold' | 'spin' | 'tick' | 'undo';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playAuctionSound(effect: AuctionSoundEffect, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + startOffset + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  switch (effect) {
    case 'bid':
      playTone(660, 0, 0.09, 'triangle', 0.14);
      playTone(880, 0.06, 0.12, 'triangle', 0.12);
      break;
    case 'tick':
      playTone(980, 0, 0.045, 'sine', 0.06);
      break;
    case 'spin':
      playTone(420, 0, 0.04, 'square', 0.05, 580);
      break;
    case 'undo':
      playTone(440, 0, 0.12, 'triangle', 0.1, 280);
      break;
    case 'sold':
      // Resonant gavel thud + triumphant three-note chime
      playTone(130, 0, 0.18, 'triangle', 0.25, 58);
      playTone(523.25, 0.12, 0.18, 'triangle', 0.16);
      playTone(659.25, 0.22, 0.2, 'triangle', 0.16);
      playTone(783.99, 0.32, 0.38, 'triangle', 0.2);
      break;
    case 'unsold':
      // Double muted gavel knock descending
      playTone(150, 0, 0.14, 'triangle', 0.2, 70);
      playTone(260, 0.14, 0.22, 'sine', 0.12, 165);
      break;
  }
}
```

## FILE: `src/utils/teamImporter.ts` (286 lines)

```ts
export interface ImportedTeamDraft {
  name: string;
  shortCode: string;
  color: string;
  logo: string;
  purseTotal: number;
  maxSquadSize: number;
  managerPin?: string;
  warning?: string;
}

export interface TeamImportParseResult {
  teams: ImportedTeamDraft[];
  warnings: string[];
  format: 'json' | 'csv';
}

const DEFAULT_TEAM_COLORS = [
  '#EAB308',
  '#3B82F6',
  '#10B981',
  '#F43F5E',
  '#8B5CF6',
  '#F97316',
  '#06B6D4',
];

export function normalizeDriveImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;

  // Convert Google Drive file sharing links to direct viewable image URLs
  // e.g. https://drive.google.com/file/d/<ID>/view?usp=sharing
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }

  // e.g. https://drive.google.com/open?id=<ID> or https://drive.google.com/uc?id=<ID>
  const queryIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${queryIdMatch[1]}`;
  }

  return trimmed;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parsePositiveInt(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  const cleaned = String(raw ?? '')
    .replace(/[^0-9.]/g, '')
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

function deriveShortCode(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    const initials = words.map((w) => w[0]).join('').toUpperCase();
    if (initials.length >= 2) return initials.slice(0, 4);
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'TM';
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

export function matrixToCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(','),
    )
    .join('\n');
}

function mapTeamObjectRecord(
  record: Record<string, unknown>,
  rowIndex: number,
): ImportedTeamDraft | null {
  const byKey = new Map<string, unknown>();
  for (const [k, v] of Object.entries(record)) {
    byKey.set(normalizeHeader(k), v);
  }

  const pick = (aliases: string[]): string => {
    for (const alias of aliases) {
      const val = byKey.get(alias);
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val).trim();
      }
    }
    return '';
  };

  const name = pick(['name', 'teamname', 'team', 'franchise', 'franchisename', 'club']);
  if (!name) return null;

  const rawShort = pick(['shortcode', 'shortname', 'code', 'abbr', 'abbreviation', 'tag']);
  const shortCode = (rawShort || deriveShortCode(name)).toUpperCase().slice(0, 4);
  const rawPurse = pick(['pursetotal', 'purse', 'budget', 'totalpurse', 'initialpurse', 'balance']);
  const purseTotal = rawPurse ? Math.max(1000, parsePositiveInt(rawPurse, 50000)) : 50000;
  const rawSquad = pick(['maxsquadsize', 'maxplayers', 'squadsize', 'maxsquad', 'playerslimit', 'slots']);
  const maxSquadSize = rawSquad ? Math.min(30, Math.max(1, parsePositiveInt(rawSquad, 15))) : 15;
  const rawColor = pick(['color', 'teamcolor', 'hex', 'theme']);
  const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
    ? rawColor
    : DEFAULT_TEAM_COLORS[(rowIndex - 1) % DEFAULT_TEAM_COLORS.length];
  const rawLogo = pick(['logo', 'logourl', 'crest', 'badge', 'image', 'imageurl', 'photourl']);
  const logo = normalizeDriveImageUrl(rawLogo);
  const managerPin = pick(['managerpin', 'pin', 'passcode', 'teampin']) || undefined;

  let warning: string | undefined;
  if (!rawPurse) {
    warning = `Row ${rowIndex}: Purse missing for "${name}", defaulted to 50,000.`;
  }

  return {
    name: name.slice(0, 50),
    shortCode,
    color,
    logo,
    purseTotal,
    maxSquadSize,
    managerPin,
    warning,
  };
}

export function parseTeamRegistrationPayload(
  input: string,
  hintFilename?: string,
): TeamImportParseResult {
  const trimmed = input.trim().replace(/^\uFEFF/, '');
  if (!trimmed) {
    throw new Error('Team import input is empty.');
  }

  const looksJson =
    hintFilename?.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('[') ||
    trimmed.startsWith('{');

  if (looksJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('Invalid JSON syntax for teams.');
    }

    let list: unknown[] = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const candidate = obj.teams || obj.franchises || obj.data || obj.items;
      if (Array.isArray(candidate)) {
        list = candidate;
      }
    }

    if (list.length === 0) {
      throw new Error('JSON must contain an array of team objects (or a "teams" array).');
    }

    const teams: ImportedTeamDraft[] = [];
    const warnings: string[] = [];
    list.forEach((entry, idx) => {
      if (entry && typeof entry === 'object') {
        const mapped = mapTeamObjectRecord(entry as Record<string, unknown>, idx + 1);
        if (mapped) {
          teams.push(mapped);
          if (mapped.warning) warnings.push(mapped.warning);
        } else {
          warnings.push(`Row ${idx + 1}: Skipped because team "name" was empty.`);
        }
      }
    });

    if (teams.length === 0) {
      throw new Error('No valid team records found in JSON.');
    }
    return { teams, warnings, format: 'json' };
  }

  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    throw new Error('Team CSV/Sheet must include a header row and at least one team row.');
  }

  const headers = matrix[0];
  const teams: ImportedTeamDraft[] = [];
  const warnings: string[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      obj[h] = cells[cIdx] ?? '';
    });
    const mapped = mapTeamObjectRecord(obj, r);
    if (mapped) {
      teams.push(mapped);
      if (mapped.warning) warnings.push(mapped.warning);
    } else {
      warnings.push(`Row ${r}: Skipped because team name is missing.`);
    }
  }

  if (teams.length === 0) {
    throw new Error('No valid team rows found. Ensure a "name" (or "teamName") column exists.');
  }

  return { teams, warnings, format: 'csv' };
}

export const SAMPLE_TEAM_CSV_TEMPLATE = [
  'name,shortCode,purseTotal,maxSquadSize,color,logo,managerPin',
  "Batch '18 Strikers,STR,50000,15,#EAB308,,1001",
  "Batch '19 Royals,ROY,50000,15,#3B82F6,,1002",
  "Batch '20 Tigers,TGR,50000,15,#10B981,,1003",
  "Batch '21 Knights,KNT,50000,15,#F43F5E,,1004",
].join('\n');
```
