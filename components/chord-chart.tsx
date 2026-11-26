import { useMemo } from 'react'
import { parseSong, transposeChord } from '@/lib/music'

export function ChordChart({
  content,
  steps,
  useFlats,
  fontSize,
  showChords,
}: {
  content: string
  steps: number
  useFlats: boolean
  fontSize: number
  showChords: boolean
}) {
  const lines = useMemo(() => parseSong(content), [content])

  if (!content.trim()) {
    return <p className="text-muted-foreground">This song is empty. Switch to Edit to add lyrics and chords.</p>
  }

  return (
    <div className="flex flex-col leading-snug" style={{ fontSize }}>
      {lines.map((line, i) => {
        if (line.type === 'blank') return <div key={i} className="h-[0.9em]" aria-hidden="true" />
        if (line.type === 'section') {
          return (
            <h3
              key={i}
              className="mt-2 mb-1 text-[0.72em] font-semibold tracking-widest text-muted-foreground uppercase"
            >
              {line.label}
            </h3>
          )
        }
        if (!line.hasChords || !showChords) {
          return (
            <p key={i} className="whitespace-pre-wrap">
              {line.segments.map((s) => s.text).join('')}
            </p>
          )
        }
        return (
          <p key={i} className="flex flex-wrap items-end">
            {line.segments.flatMap((seg, j) => {
              const words = seg.text.split(/(?<=\s)/)
              return words.map((word, k) => {
                const chord = k === 0 && seg.chord ? transposeChord(seg.chord, steps, useFlats) : null
                return (
                  <span key={`${j}-${k}`} className="inline-flex flex-col">
                    <span className="min-h-[1.3em] pr-[0.35em] font-mono text-[0.88em] font-semibold text-chord">
                      {chord ?? '\u00a0'}
                    </span>
                    <span className="whitespace-pre">{word || '\u00a0'}</span>
                  </span>
                )
              })
            })}
          </p>
        )
      })}
    </div>
  )
}
