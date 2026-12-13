import { IconArrowUpRight } from '@/icons'
import Badge from '@/components/ui/Badge'
import type { GithubInstallation } from '@/hooks/useGithub'

/** Accounts the app is installed on, each linking to its repo settings. */
export function Installations({ installations }: { installations: GithubInstallation[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {installations.map((installation) => (
        <li key={installation.id}>
          <a
            href={installation.settingsUrl}
            target="_blank"
            rel="noreferrer"
            title="Choose which repos the app can access"
            className="group inline-flex h-7 items-center gap-1.5 rounded-full bg-wash pr-2 pl-1 text-[12.5px] font-medium shadow-[inset_0_0_0_var(--hairline)_var(--border)] transition-colors hover:bg-muted"
          >
            {installation.avatarUrl ? (
              <img src={installation.avatarUrl} alt="" className="size-5 rounded-full" />
            ) : (
              <span className="size-1" />
            )}
            {installation.account}
            <Badge className="h-[18px] bg-surface px-1.5">
              {installation.repositorySelection === 'all' ? 'all repos' : 'selected repos'}
            </Badge>
            <IconArrowUpRight className="size-3 text-fg-subtle transition-colors group-hover:text-foreground" />
          </a>
        </li>
      ))}
    </ul>
  )
}
