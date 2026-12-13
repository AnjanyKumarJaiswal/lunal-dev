/** Where a file will be, while it loads: a few lines of code-shaped bars. */
const LINES = [38, 62, 0, 24, 71, 55, 66, 30, 0, 44, 78, 52, 20, 0, 58, 36]

export default function CodeSkeleton() {
  return (
    <div className="size-full overflow-hidden py-3" aria-busy aria-label="Loading file">
      {LINES.map((width, index) => (
        <div key={index} className="flex h-[19px] items-center gap-5 pr-4 pl-4">
          <span className="h-2 w-4 shrink-0 rounded-sm bg-muted/60" />
          {width > 0 && (
            <span
              className="h-2 animate-pulse rounded-sm bg-muted motion-reduce:animate-none"
              style={{ width: `${width}%`, marginLeft: `${(index % 3) * 16}px`, animationDelay: `${index * 40}ms` }}
            />
          )}
        </div>
      ))}
    </div>
  )
}
