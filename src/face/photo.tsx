'use client'
// A face's photo. When it does not load, the person's letters are drawn in its place, on their own colour. This is the
// one piece of a face that needs the browser, so it is its own file and `Face` can still be drawn on a server.
import { useEffect, useRef, useState } from 'react'

export function FacePhoto({ src, letters }: { src: string; letters: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  const img = useRef<HTMLImageElement>(null)
  // A photo can fail before the page wakes up, and then no error event reaches us: look once.
  useEffect(() => { const i = img.current; if (i && i.complete && i.naturalWidth === 0 && i.getAttribute('src')) setFailed(src) }, [src])
  if (failed === src) return <>{letters}</>
  return <img ref={img} src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} />
}
