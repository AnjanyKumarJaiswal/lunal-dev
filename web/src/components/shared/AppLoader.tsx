/*
 * Full-screen loading: the Lunal coin, turning on its vertical axis. A 3D
 * coin: two faces with a rim of darkened slices between them, so it has
 * thickness edge-on. `message` is for screen readers only. `size` is the
 * coin's width in px (128 by default); its thickness grows with it.
 */

const layer = 'absolute inset-0 size-full select-none'

export default function AppLoader({ message = 'Loading…', size = 128 }: { message?: string; size?: number }) {
  const thickness = Math.round((size * 14) / 128)
  const slices = Array.from({ length: thickness + 1 }, (_, i) => i - thickness / 2)
  return (
    <div
      role="status"
      aria-label={message}
      className="flex min-h-screen items-center justify-center"
      style={{ perspective: `${(size * 700) / 128}px` }}
    >
      <div
        className="relative animate-coin-spin [transform-style:preserve-3d] motion-reduce:animate-none"
        style={{ width: size, height: size }}
      >
        {/* The rim: the coin's outline in darker metal, stacked through its thickness. */}
        {slices.map((z) => (
          <img
            key={z}
            src="/coin.webp"
            alt=""
            draggable={false}
            className={layer}
            style={{ transform: `translateZ(${z}px) scale(0.985)`, filter: 'brightness(0.42) sepia(0.5) saturate(1.4)' }}
          />
        ))}
        <Face src="/coin.webp" size={size} transform={`translateZ(${thickness / 2 + 0.5}px)`} />
        <Face src="/coin-back.webp" size={size} transform={`rotateY(180deg) translateZ(${thickness / 2 + 0.5}px)`} />
      </div>
    </div>
  )
}

const Face = ({ src, size, transform }: { src: string; size: number; transform: string }) => (
  <img
    src={src}
    alt=""
    width={size}
    height={size}
    draggable={false}
    className={`${layer} [backface-visibility:hidden]`}
    style={{ transform }}
  />
)
