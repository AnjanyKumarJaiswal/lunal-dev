-- New-task defaults: the sandbox key and the machine size.
ALTER TABLE "User" ADD COLUMN "defaultSandboxCredentialId" TEXT;
ALTER TABLE "User" ADD COLUMN "defaultSize" TEXT;
