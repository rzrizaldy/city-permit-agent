// Static build stand-in for next/image: a plain <img> that fills its box like `fill`.
import type { ImgHTMLAttributes } from 'react'

type Props = ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; unoptimized?: boolean }

export default function Image({ fill, unoptimized, style, ...rest }: Props) {
  void unoptimized
  const fillStyle = fill
    ? { position: 'absolute' as const, inset: 0, width: '100%', height: '100%', objectFit: 'contain' as const }
    : undefined
  return <img {...rest} style={{ ...fillStyle, ...style }} />
}
