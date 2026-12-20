# Mobile release announcements

The Android app checks the published version when opened or resumed and periodically while active. Android may also schedule background checks. Background checks have no guaranteed execution time.

Remote release announcements target registered Android devices running an older version. Registration requires notification permission, an available Expo project identifier and a working native push provider. Devices using releases from before push registration was introduced cannot receive remote announcements until they install and open a supporting release. A provider acceptance ticket does not confirm delivery to the device.

## Deployment

The two new PostgreSQL tables are defined in prisma/schema.prisma. An additive SQL script is available at prisma/sql/mobile-push-device.sql for an existing database. Apply the schema change through your normal production database deployment process before deploying the web app.

Build the Android release with npm run mobile:release and verify it with npm run mobile:release:check. Deploy the web app with the generated APK and version manifest. Code changes alone do not create or publish an APK.

The release announcement endpoint uses the deployed version manifest. A production deployment status event can invoke it through the GitHub workflow. The daily Vercel schedule provides a fallback. The endpoint retries incomplete announcements on subsequent invocations. Browser delivery also requires existing browser subscriptions and a working web push service.

Notification taps open the app updates screen or the browser download page. Other notification routes use their supplied destinations when available. Device permissions, connectivity, provider availability and operating system restrictions can prevent delivery.
