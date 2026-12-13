-- Agent keys: the account's usage limits as last reported.
ALTER TABLE "ProviderCredential" ADD COLUMN "limits" JSONB;
