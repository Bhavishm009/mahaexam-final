CREATE TABLE "MobilePushDevice" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "versionCode" INTEGER NOT NULL,
    "notifiedVersionCode" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MobilePushDevice_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MobilePushDevice_token_key" ON "MobilePushDevice"("token");

CREATE TABLE "MobileReleaseAnnouncement" ("versionCode" INTEGER NOT NULL PRIMARY KEY, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "leaseUntil" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "androidComplete" BOOLEAN NOT NULL DEFAULT false, "browserComplete" BOOLEAN NOT NULL DEFAULT false);


