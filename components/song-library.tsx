'use client'

import Link from 'next/link'
import { useMemo, useState, useTransition } from 'react'
import { ChevronRight, Plus, Search, Sparkles } from 'lucide-react'
import { createSong } from '@/app/actions/songs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type SongSummary = {
  id: number
  title: string
  artist: string
  originalKey: string
  updatedAt: string
}

export function SongLibrary({ songs }: { songs: SongSummary[] }) {
  const [query, setQuery] = useState('')
  const [pending, startTransition] = useTransition()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return songs
    return songs.filter(
      (s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q),
    )
  }, [songs, query])

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Songbook</h1>
          <p className="text-sm text-muted-foreground">
            {songs.length === 1 ? '1 song' : `${songs.length} songs`} · synced to your account
          </p>
        </div>
        <Button disabled={pending} onClick={() => startTransition(() => createSong())}>
          <Plus className="size-4" aria-hidden="true" />
          New song
        </Button>
      </div>

      {songs.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center">
          <p className="font-mono text-lg text-chord">[G] [C] [D]</p>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium">No songs yet</h2>
            <p className="max-w-sm text-sm text-muted-foreground text-pretty">
              Start a chart from scratch, or load a sample hymn to see how chords and transposition work.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button disabled={pending} onClick={() => startTransition(() => createSong())}>
              <Plus className="size-4" aria-hidden="true" />
              Create first song
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => startTransition(() => createSong(true))}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              Add sample song
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or artist"
              aria-label="Search songs"
              className="h-11 pl-9"
            />
          </div>

          <ul className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
            {filtered.map((song) => (
              <li key={song.id}>
                <Link
                  href={`/songs/${song.id}`}
                  className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary font-mono text-sm font-semibold text-chord">
                    {song.originalKey}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{song.title}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {song.artist || 'Unknown artist'}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                No songs match &ldquo;{query}&rdquo;.
              </li>
            )}
          </ul>
        </div>
      )}
    </>
  )
}
