'use client'

import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { CHORD_QUALITIES, FLAT_NOTES, SHARP_NOTES } from '@/lib/music'

export function ChordPad({
  useFlats,
  onInsert,
}: {
  useFlats: boolean
  onInsert: (chord: string) => void
}) {
  const [quality, setQuality] = useState('')
  const [slashMode, setSlashMode] = useState(false)
  const [pendingRoot, setPendingRoot] = useState<string | null>(null)
  const [extRoot, setExtRoot] = useState<string | null>(null)
  const notes = useFlats ? FLAT_NOTES : SHARP_NOTES

  function handleNote(note: string) {
    if (slashMode) {
      if (!pendingRoot) {
        setPendingRoot(note)
        return
      }
      onInsert(`${pendingRoot}${quality}/${note}`)
      setPendingRoot(null)
      setSlashMode(false)
      setQuality('')
      return
    }
    onInsert(note + quality)
    setQuality('')
  }

  const status = slashMode
    ? pendingRoot
      ? `Now tap the bass note for ${pendingRoot}${quality}/…`
      : 'Slash chord: tap the chord root first'
    : quality
      ? `Next chord: ${quality} — tap a root note`
      : 'Tap a note to insert a major chord. Long-press for quick extensions.'

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {notes.map((note) => (
          <NoteButton
            key={note}
            note={note}
            highlighted={pendingRoot === note}
            onTap={() => handleNote(note)}
            onLongPress={() => setExtRoot(note)}
          />
        ))}
      </div>

      {extRoot && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-secondary p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Extensions for <span className="font-mono text-chord">{extRoot}</span>
            </p>
            <button
              type="button"
              onClick={() => setExtRoot(null)}
              className="text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CHORD_QUALITIES.map((q) => (
              <button
                key={q.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onInsert(extRoot + q.value)
                  setExtRoot(null)
                }}
                className="h-9 rounded-lg border bg-card px-3 font-mono text-sm text-chord hover:bg-accent"
              >
                {extRoot}
                {q.value}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1" role="radiogroup" aria-label="Chord quality">
        {CHORD_QUALITIES.map((q) => (
          <button
            key={q.label}
            type="button"
            role="radio"
            aria-checked={quality === q.value}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setQuality(q.value)}
            className={cn(
              'h-9 shrink-0 rounded-lg border px-3 font-mono text-sm transition-colors',
              quality === q.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-accent',
            )}
          >
            {q.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={slashMode}
          onClick={() => {
            setSlashMode((s) => !s)
            setPendingRoot(null)
          }}
          className={cn(
            'h-9 shrink-0 rounded-lg border px-3 text-sm transition-colors',
            slashMode
              ? 'border-primary bg-primary text-primary-foreground'
              : 'bg-secondary text-secondary-foreground hover:bg-accent',
          )}
        >
          Slash /
        </button>
      </div>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {status}
      </p>
    </div>
  )
}

function NoteButton({
  note,
  highlighted,
  onTap,
  onLongPress,
}: {
  note: string
  highlighted: boolean
  onTap: () => void
  onLongPress: () => void
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)

  function clear() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  return (
    <button
      type="button"
      // Keep focus (and the caret) in the lyrics textarea while tapping chords.
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={() => {
        longPressed.current = false
        timer.current = setTimeout(() => {
          longPressed.current = true
          onLongPress()
        }, 450)
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => {
        e.preventDefault()
        clear()
        if (!longPressed.current) onLongPress()
        longPressed.current = true
      }}
      onClick={() => {
        if (longPressed.current) {
          longPressed.current = false
          return
        }
        onTap()
      }}
      className={cn(
        'h-12 touch-manipulation rounded-xl border font-mono text-base font-semibold transition-colors select-none',
        highlighted
          ? 'border-primary bg-primary text-primary-foreground'
          : 'bg-card text-chord hover:bg-accent active:bg-accent',
      )}
    >
      {note}
    </button>
  )
}
