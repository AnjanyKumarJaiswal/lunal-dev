import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/classes'

/**
 * GitHub's answer to a sign-in started in the mobile app (which marks the
 * `state` with ".app") goes back to it, code and all, and the app finishes it.
 * Only ever to the app's own address: one named in the link could be anybody's,
 * and would get the code.
 */
const FROM_APP = /^[\w-]+\.[\w-]+\.app$/

export default function ReturnToApp({ children }: { children: ReactNode }) {
  const [params] = useSearchParams()
  const [here, setHere] = useState(false)
  const fromApp = !here && FROM_APP.test(params.get('state') ?? '')
  const link = `lunal://github-callback?${params.toString()}`

  useEffect(() => {
    if (fromApp) window.location.replace(link)
  }, [fromApp, link])

  if (!fromApp) return children
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex flex-col gap-1">
        <h1 className="text-[17px] font-semibold text-foreground">Back to the app</h1>
        <p className="text-[13.5px] text-fg-muted">Lunal on your phone finishes connecting GitHub.</p>
      </div>
      <a href={link} className={buttonClass({ variant: 'primary' })}>
        Open Lunal
      </a>
      <Button variant="ghost" size="sm" onClick={() => setHere(true)}>
        Finish here instead
      </Button>
    </main>
  )
}
