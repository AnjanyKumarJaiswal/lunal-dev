import { Image } from 'expo-image'
import { useState } from 'react'
import Icon from '@/components/Icon'
import { useColors } from '@/lib/theme'

/** A page's own icon; the globe until there's one that can be drawn. */
export default function SiteIcon({ icon, size }: { icon?: string; size: number }) {
  const c = useColors()
  const [broken, setBroken] = useState<string | null>(null)
  if (!icon || broken === icon) return <Icon ios="globe" md="language" size={size} color={c.fgMuted} />
  return (
    <Image
      source={{ uri: icon }}
      onError={() => setBroken(icon)}
      contentFit="contain"
      accessible={false}
      style={{ width: size, height: size, borderRadius: size / 6 }}
    />
  )
}
