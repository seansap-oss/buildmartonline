# Manipur Buildmart

[Storefront](https://buildmartonline1.vercel.app/) · [Showroom QR](https://buildmartonline1.vercel.app/showroom.html) · [Staff admin](https://buildmartonline1.vercel.app/admin) · [Android APK](https://buildmartonline1.vercel.app/downloads/ManipurBuildmart.apk)

## Production

The Vercel project buildmartonline1 runs build-site.cjs to copy the public storefront into dist. Functions in api/ handle the catalog, staff updates, bookings and Android sessions. Use the root Vercel address for customer links. The previous GitHub Pages homepage redirects visitors there.

Connect a private Vercel Blob store in production with BLOB_READ_WRITE_TOKEN. Its private objects hold the edited catalog, visit requests, account hashes and session records. The initial catalog is seed.json. Keep the complete catalog including compressed photos below 4 MB per save. Booking times are in India. Staff confirm each visit separately.

ADMIN_KEY_HASH must be the lowercase hex SHA-256 digest of the production admin key. Without this setting, staff operations fail closed. Keep the original high-entropy key private and out of source control. Local and production accounts and keys are separate. In App access, create or delete Android users. Signed-in devices recheck access every 15 seconds and on resume. Browser users can browse without authentication. Account sharing is possible if a user shares their password.

## Development

Use Node 22 or newer, npm ci and npm start. The local server listens on port 4189 and stores private files under data/. Use data/admin-key.txt for local admin. Local edits do not publish to Vercel. Run node --test test-access.cjs to check the account lifecycle. Run node build-site.cjs to build the Vercel static files.

## Mobile

The web manifest and service worker enable home screen installation and offline reopening after an online visit. In Safari or Chrome on iPhone, select Share → Add to Home Screen. Enable Open as Web App if offered. Browsers and operating systems control exit behaviour.

The signed Android client reads store.json on the main branch to find the HTTPS origin. Protect write access to this repository. Use Android Studio's Java runtime, SDK 35 and Build Tools 36.0.0 on Windows to run ./android/build.ps1. Increase the version code before releasing updates. Back up the signing key and password under %LOCALAPPDATA%/ManipurBuildmart/signing/ privately. Never publish the local emulator variant built with -Emulator.

## Preview content

Inventory, prices, location and social links are illustrative. Numbered editorial photos and product shots came from Highgrove Bathrooms. Confirm usage rights or replace them with owned images before commercial use. Stone samples come from Poly Haven. Montserrat and Font Awesome Free include license files under assets. QR generation uses Kazuhiko Arase's qrcode-generator under the MIT license.
