/** Model discoveries in flight, by agent key (see model-discovery.ts): kept apart so the key's listing can say so without importing the job. */
export const discovering = new Map<string, Promise<void>>()
