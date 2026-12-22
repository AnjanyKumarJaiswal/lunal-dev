const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()

/** Null until mobile/.env has a real key: the app shows how to set it. */
export const clerkPublishableKey = key && key !== 'pk_test_xxx' ? key : null

/** Core's API, with `/api` and without a trailing slash. */
export const apiUrl = (process.env.EXPO_PUBLIC_API_URL?.trim() || 'http://localhost:4000/api').replace(/\/+$/, '')
