import { createContext, useContext } from 'react'

/**
 * Opens a local address in the task's in-app browser. Given by the task page,
 * so links in agent replies (http://localhost:4321) open there: in a normal
 * tab they'd point at the user's own machine, not the sandbox.
 */
export const OpenInBrowserContext = createContext<((address: string) => void) | null>(null)

export const useOpenInBrowser = () => useContext(OpenInBrowserContext)
