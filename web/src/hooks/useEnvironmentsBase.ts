import { useLocation } from 'react-router-dom'

/** Where the environments pages live here: inside Settings, or on their own. Links stay on the same side. */
export const useEnvironmentsBase = () => (useLocation().pathname.startsWith('/settings') ? '/settings/environments' : '/environments')
