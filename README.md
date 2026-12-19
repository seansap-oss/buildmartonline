# Manipur Buildmart

[Open the public catalog](https://seansap-oss.github.io/buildmartonline/) · [Print the showroom QR](https://seansap-oss.github.io/buildmartonline/showroom.html) · [Android preview APK](https://seansap-oss.github.io/buildmartonline/downloads/ManipurBuildmart.apk)

## Current GitHub-only setup

GitHub Pages hosts a public, installable catalog using seed.json. Anyone can browse it without a password. In Safari or Chrome on iPhone choose Share → Add to Home Screen. Enable Open as Web App if offered. Browser and OS controls can close a tab or an installed web app without invoking a website's exit prompt.

The Android APK is signed and requires an online staff-issued account. **Public Android login is not active yet.** The published APK displays a setup notice while store.json has an empty origin. The web catalog remains public. Customer accounts, private staff changes and visit requests are local to the Node server until a backend is hosted. A shared APK does not contain credentials, but people can still share their own passwords.

## Run the full store locally

Use Node 22 or newer. No npm dependencies are needed. Run `npm start`, then open [the store](http://127.0.0.1:4189/) or [staff admin](http://127.0.0.1:4189/admin). The first start creates data/admin-key.txt. Use this key to sign in. ADMIN_KEY overrides the local key. Never commit it or anything under data/.

- Store edits the logo, colours, contact details and social profile URLs. Blank social URLs hide the icons.
- Slideshow and Promotions edit the hero and three promotional cards.
- Products manages images, stock, prices and sale status. Tile and stone prices are per square foot. Newest products appear first.
- Visit requests shows preferred appointment times in India. Contact customers separately to confirm.
- App access creates and deletes Android accounts. Deletion invalidates active sessions. The app rechecks every 15 seconds and on resume. Sessions expire in seven days or on server restart. Passwords are salted and hashed using scrypt.
- In local mode the printable QR targets the GitHub Pages catalog. To update the public sample catalog, review and publish only the intended public product content in seed.json on main. Do not publish the data directory.

The file-backed server is for one local instance. Back up data privately. Store saves have a 16 MB limit. Wishlists and selections stay in browser storage. Use `node --test test-access.cjs` for isolated API checks.

## Android build

The Windows build script uses Android Studio's Java runtime, Android SDK platform 35 and Build Tools 36.0.0. Run `./android/build.ps1` from PowerShell. The release artifact is downloads/ManipurBuildmart.apk. Back up the private signing key and password in %LOCALAPPDATA%/ManipurBuildmart/signing/ securely. Keep using the same key and increment the manifest version code when releasing updates.

For local testing run `./android/build.ps1 -Emulator` and install the resulting preview APK from %TEMP%/mbcheck/ on an Android emulator. It has a separate package ID and connects to the host's local server via 10.0.2.2 port 4189. Never publish the emulator build.

The release reads store.json from the main branch of this repository. To enable remote sign-in later, provision a persistent Node server behind an HTTPS reverse proxy preserving the original Host, set PUBLIC_ORIGIN to its HTTPS origin, and set a private ADMIN_KEY. Protect the admin endpoint and apply request limits at the proxy. Test /app and /api/session, then set store.json origin to that same HTTPS origin without a trailing slash. Protect repository write access because this file controls the app's destination. GitHub Pages itself cannot run this backend.

## Preview content

The inventory, prices, location and social links are illustrative. Numbered editorial photos and product shots came from [Highgrove Bathrooms](https://www.highgrovebathrooms.com.au/). Confirm usage rights or replace them with owned images before commercial use. Stone samples come from [Poly Haven](https://polyhaven.com/textures). Montserrat and Font Awesome Free include license files under assets. QR generation uses Kazuhiko Arase's qrcode-generator under the MIT license.

