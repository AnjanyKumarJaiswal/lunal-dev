import { createContext, useContext, type ReactNode } from 'react'

/** The editor's "…" menu, given by the editor area to each file's header row. */
export const EditorActionsContext = createContext<ReactNode>(null)
export const useEditorActions = () => useContext(EditorActionsContext)
