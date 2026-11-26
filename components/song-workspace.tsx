'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Minus, Pencil, Play, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { deleteSong, updateSong, type SongInput } from '@/app/actions/songs'
import { cn } from '@/lib/utils'
import {
  KEY_OPTIONS,
  resolveFlats,
  semitonesBetween,
  transposeContent,
  transposeKey,
  type Accidentals,
} from '@/lib/music'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChordChart } from '@/components/chord-chart'
import { ChordPad } from '@/components/chord-pad'

type SongData = SongInput & { id: number }
type SaveState = 'saved' | 'dirty' | 'saving' | 'error'

const selectClass =
  'h-9 rounded-md border border-input bg-secondary px-2 font-mono text-sm text-foreground focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none'

export function SongWorkspace({ song, initialMode }: { song: SongData; initialMode: 'play' | 'edit' }) {
  const [mode, setMode] = useState(initialMode)
  const [draft, setDraft] = useState<SongInput>({
    title: song.title,
    artist: song.artist,
    originalKey: song.originalKey,
    content: song.content,
  })
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [steps, setSteps] = useState(0)
  const [accidentals, setAccidentals] = useState<Accidentals>('auto')
  const [fontSize, setFontSize] = useState(20)
  const [showChords, setShowChords] = useState(true)
  const [deleting, startDelete] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastSaved = useRef(JSON.stringify(draft))

  const displayKey = transposeKey(draft.originalKey, steps, accidentals)
  const useFlats = resolveFlats(displayKey, accidentals)

  useEffect(() => {
    const serialized = JSON.stringify(draft)
    if (serialized === lastSaved.current) return
    setSaveState('dirty')
    const timer = setTimeout(async () => {
      setSaveState('saving')
      try {
        await updateSong(song.id, draft)
        lastSaved.current = serialized
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [draft, song.id])

  useEffect(() => {
    if (saveState === 'saved') return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState])

  function update<K extends keyof SongInput>(key: K, value: SongInput[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
  }

  function insertChord(chord: string) {
    const el = textareaRef.current
    const token = `[${chord}]`
    if (!el) {
      update('content', draft.content + token)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = draft.content.slice(0, start) + token + draft.content.slice(end)
    update('content', next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + token.length, start + token.length)
    })
  }

  function applyTransposeToSong() {
    setDraft((d) => ({
      ...d,
      originalKey: displayKey,
      content: transposeContent(d.content, steps, useFlats),
    }))
    setSteps(0)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4">
          <Link
            href="/"
            aria-label="Back to songbook"
            className="flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{draft.title || 'Untitled song'}</span>
            <SaveIndicator state={saveState} />
          </div>
          <div className="flex rounded-lg border bg-secondary p-0.5" role="tablist" aria-label="Mode">
            <ModeTab active={mode === 'play'} onClick={() => setMode('play')} icon={<Play className="size-3.5" />}>
              Play
            </ModeTab>
            <ModeTab active={mode === 'edit'} onClick={() => setMode('edit')} icon={<Pencil className="size-3.5" />}>
              Edit
            </ModeTab>
          </div>
        </div>
      </header>

      <TransposeBar
        originalKey={draft.originalKey}
        displayKey={displayKey}
        steps={steps}
        setSteps={setSteps}
        accidentals={accidentals}
        setAccidentals={setAccidentals}
        onApply={mode === 'edit' && steps !== 0 ? applyTransposeToSong : undefined}
      />

      {mode === 'play' ? (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 md:py-10">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-semibold tracking-tight text-balance">{draft.title}</h1>
            {draft.artist && <p className="text-muted-foreground">{draft.artist}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border bg-secondary">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Smaller text"
                onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              >
                <span className="text-xs font-semibold">A-</span>
              </Button>
              <span className="w-10 text-center font-mono text-xs text-muted-foreground">{fontSize}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Larger text"
                onClick={() => setFontSize((s) => Math.min(40, s + 2))}
              >
                <span className="text-base font-semibold">A+</span>
              </Button>
            </div>
            <Button variant="outline" size="sm" aria-pressed={!showChords} onClick={() => setShowChords((v) => !v)}>
              {showChords ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {showChords ? 'Lyrics only' : 'Show chords'}
            </Button>
          </div>
          <ChordChart
            content={draft.content}
            steps={steps}
            useFlats={useFlats}
            fontSize={fontSize}
            showChords={showChords}
          />
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row">
          <section className="flex flex-1 flex-col gap-4" aria-label="Song editor">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={draft.title} onChange={(e) => update('title', e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="artist">Artist</Label>
                <Input
                  id="artist"
                  value={draft.artist}
                  placeholder="Optional"
                  onChange={(e) => update('artist', e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="key">Written in</Label>
                <select
                  id="key"
                  value={draft.originalKey}
                  onChange={(e) => update('originalKey', e.target.value)}
                  className={cn(selectClass, 'h-9 w-full sm:w-24')}
                >
                  {KEY_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content">Lyrics and chords</Label>
              <textarea
                id="content"
                ref={textareaRef}
                value={draft.content}
                onChange={(e) => update('content', e.target.value)}
                spellCheck={false}
                placeholder={'Verse 1\nA[G]mazing grace, how [C]sweet the [G]sound'}
                className="min-h-[50dvh] w-full resize-y rounded-xl border border-input bg-card p-4 font-mono text-[15px] leading-relaxed focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
              />
              <p className="text-xs text-muted-foreground text-pretty">
                Put chords in brackets right before the syllable: <code className="text-chord">[G]Amazing</code>. Lines
                like <code className="text-foreground">Verse 1</code> or <code className="text-foreground">Chorus</code>{' '}
                become section headers.
              </p>
            </div>

            <Button
              variant="ghost"
              className="self-start text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={deleting}
              onClick={() => {
                if (confirm(`Delete “${draft.title}”? This can’t be undone.`)) {
                  startDelete(() => deleteSong(song.id))
                }
              }}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete song
            </Button>
          </section>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-32 lg:w-96 lg:self-start" aria-label="Chord buttons">
            <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
              <h2 className="text-sm font-medium">Insert chord at cursor</h2>
              <ChordPad useFlats={resolveFlats(draft.originalKey, accidentals)} onInsert={insertChord} />
            </div>
          </aside>
        </main>
      )}
    </div>
  )
}

function TransposeBar({
  originalKey,
  displayKey,
  steps,
  setSteps,
  accidentals,
  setAccidentals,
  onApply,
}: {
  originalKey: string
  displayKey: string
  steps: number
  setSteps: (fn: (s: number) => number) => void
  accidentals: Accidentals
  setAccidentals: (a: Accidentals) => void
  onApply?: () => void
}) {
  const minor = originalKey.endsWith('m')
  const keyChoices = KEY_OPTIONS.filter((k) => k.endsWith('m') === minor)

  return (
    <div className="sticky top-14 z-10 border-b bg-card/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="Transpose down a half step" onClick={() => setSteps((s) => s - 1)}>
            <Minus className="size-4" aria-hidden="true" />
          </Button>
          <label className="sr-only" htmlFor="display-key">
            Display key
          </label>
          <select
            id="display-key"
            value={keyChoices.includes(displayKey) ? displayKey : ''}
            onChange={(e) => {
              const target = e.target.value
              setSteps(() => {
                const diff = semitonesBetween(originalKey, target)
                return diff > 6 ? diff - 12 : diff
              })
            }}
            className={cn(selectClass, 'w-20 border-primary/50 text-center text-base font-semibold text-chord')}
          >
            {!keyChoices.includes(displayKey) && <option value="">{displayKey}</option>}
            {keyChoices.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <Button variant="outline" size="icon" aria-label="Transpose up a half step" onClick={() => setSteps((s) => s + 1)}>
            <Plus className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <span className="text-xs text-muted-foreground">
          {steps === 0 ? `Original key (${originalKey})` : `${steps > 0 ? '+' : ''}${steps} from ${originalKey}`}
        </span>

        <div className="ml-auto flex items-center gap-2">
          {steps !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setSteps(() => 0)}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
          {onApply && (
            <Button size="sm" onClick={onApply}>
              Save in {displayKey}
            </Button>
          )}
          <label className="sr-only" htmlFor="accidentals">
            Sharps or flats
          </label>
          <select
            id="accidentals"
            value={accidentals}
            onChange={(e) => setAccidentals(e.target.value as Accidentals)}
            className={cn(selectClass, 'font-sans')}
          >
            <option value="auto">Auto #/b</option>
            <option value="sharps">Sharps (#)</option>
            <option value="flats">Flats (b)</option>
          </select>
        </div>
      </div>
    </div>
  )
}

function ModeTab({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors',
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <span aria-hidden="true">{icon}</span>
      {children}
    </button>
  )
}

function SaveIndicator({ state }: { state: SaveState }) {
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
      {state === 'saved' && (
        <>
          <Check className="size-3" aria-hidden="true" /> Saved
        </>
      )}
      {state === 'dirty' && 'Unsaved changes'}
      {state === 'saving' && (
        <>
          <Loader2 className="size-3 animate-spin" aria-hidden="true" /> Saving…
        </>
      )}
      {state === 'error' && <span className="text-destructive">Couldn’t save — retrying on next edit</span>}
    </span>
  )
}
