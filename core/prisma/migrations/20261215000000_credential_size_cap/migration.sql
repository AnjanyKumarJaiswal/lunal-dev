-- Sandbox keys: the smallest size the provider turned down as too big for the account.
ALTER TABLE "ProviderCredential" ADD COLUMN "sizeCap" JSONB;
