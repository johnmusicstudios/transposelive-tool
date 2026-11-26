export const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

export type Accidentals = 'auto' | 'sharps' | 'flats'

export const KEY_OPTIONS = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B',
  'Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm',
]

export const CHORD_QUALITIES = [
  { value: '', label: 'Maj' },
  { value: 'm', label: 'm' },
  { value: '7', label: '7' },
  { value: 'm7', label: 'm7' },
  { value: 'maj7', label: 'maj7' },
  { value: 'sus4', label: 'sus4' },
  { value: 'sus2', label: 'sus2' },
  { value: 'add9', label: 'add9' },
  { value: '2', label: '2' },
  { value: '6', label: '6' },
  { value: '9', label: '9' },
  { value: 'dim', label: 'dim' },
  { value: 'aug', label: 'aug' },
  { value: '5', label: '5' },
]

const FLAT_MAJOR_ROOTS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'])
const FLAT_MINOR_ROOTS = new Set(['D', 'G', 'C', 'F', 'Bb', 'Eb'])

export function noteIndex(note: string): number {
  const sharp = SHARP_NOTES.indexOf(note as (typeof SHARP_NOTES)[number])
  if (sharp !== -1) return sharp
  return FLAT_NOTES.indexOf(note as (typeof FLAT_NOTES)[number])
}

export function noteName(index: number, useFlats: boolean): string {
  const i = ((index % 12) + 12) % 12
  return useFlats ? FLAT_NOTES[i] : SHARP_NOTES[i]
}

export function parseKey(key: string): { root: string; minor: boolean } {
  const match = key.match(/^([A-G][#b]?)(m?)$/)
  if (!match) return { root: 'C', minor: false }
  return { root: match[1], minor: match[2] === 'm' }
}

export function prefersFlats(key: string): boolean {
  const { root, minor } = parseKey(key)
  return minor ? FLAT_MINOR_ROOTS.has(root) : FLAT_MAJOR_ROOTS.has(root)
}

export function resolveFlats(targetKey: string, mode: Accidentals): boolean {
  if (mode === 'flats') return true
  if (mode === 'sharps') return false
  return prefersFlats(targetKey)
}

export function transposeKey(key: string, steps: number, mode: Accidentals = 'auto'): string {
  const { root, minor } = parseKey(key)
  const idx = noteIndex(root)
  if (idx === -1) return key
  const newIdx = idx + steps
  if (mode !== 'auto') return noteName(newIdx, mode === 'flats') + (minor ? 'm' : '')
  // Pick the spelling that conventionally reads best for the new key.
  const flatCandidate = noteName(newIdx, true) + (minor ? 'm' : '')
  const sharpCandidate = noteName(newIdx, false) + (minor ? 'm' : '')
  if (flatCandidate === sharpCandidate) return flatCandidate
  return prefersFlats(flatCandidate) ? flatCandidate : sharpCandidate
}

const CHORD_RE = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/

export function transposeChord(chord: string, steps: number, useFlats: boolean): string {
  const match = chord.trim().match(CHORD_RE)
  if (!match) return chord
  const [, root, suffix, bass] = match
  const rootIdx = noteIndex(root)
  if (rootIdx === -1) return chord
  let result = noteName(rootIdx + steps, useFlats) + suffix
  if (bass) {
    const bassIdx = noteIndex(bass)
    if (bassIdx !== -1) result += '/' + noteName(bassIdx + steps, useFlats)
  }
  return result
}

export function transposeContent(content: string, steps: number, useFlats: boolean): string {
  return content.replace(/\[([^\]]+)\]/g, (_, chord: string) => `[${transposeChord(chord, steps, useFlats)}]`)
}

export function semitonesBetween(fromKey: string, toKey: string): number {
  const a = noteIndex(parseKey(fromKey).root)
  const b = noteIndex(parseKey(toKey).root)
  if (a === -1 || b === -1) return 0
  return (((b - a) % 12) + 12) % 12
}

export type ChordSegment = { chord: string | null; text: string }
export type ParsedLine =
  | { type: 'section'; label: string }
  | { type: 'blank' }
  | { type: 'lyrics'; segments: ChordSegment[]; hasChords: boolean }

const SECTION_RE =
  /^\s*(?:\{\s*(?:c|comment|title)?:?\s*(.+?)\s*\}|((?:verse|chorus|pre-chorus|prechorus|bridge|intro|outro|tag|ending|interlude|instrumental|refrain|vamp)(?:\s*\d+)?(?:\s*\(.*\))?)\s*:?)\s*$/i

export function parseSong(content: string): ParsedLine[] {
  return content.split('\n').map((raw): ParsedLine => {
    const line = raw.replace(/\r$/, '')
    if (line.trim() === '') return { type: 'blank' }
    const section = line.match(SECTION_RE)
    if (section) return { type: 'section', label: (section[1] ?? section[2]).trim() }

    const segments: ChordSegment[] = []
    const re = /\[([^\]]+)\]/g
    let last = 0
    let pendingChord: string | null = null
    let m: RegExpExecArray | null
    while ((m = re.exec(line)) !== null) {
      const text = line.slice(last, m.index)
      if (text || pendingChord !== null) segments.push({ chord: pendingChord, text })
      pendingChord = m[1]
      last = m.index + m[0].length
    }
    const tail = line.slice(last)
    if (tail || pendingChord !== null) segments.push({ chord: pendingChord, text: tail })
    return { type: 'lyrics', segments, hasChords: segments.some((s) => s.chord !== null) }
  })
}

export const SAMPLE_SONG = {
  title: 'Amazing Grace',
  artist: 'John Newton',
  originalKey: 'G',
  content: `Verse 1
A[G]mazing grace, how [G7]sweet the [C]sound
That [G]saved a wretch like [D]me
I [G]once was lost, but [G7]now am [C]found
Was [G]blind but [D]now I [G]see

Verse 2
'Twas [G]grace that taught my [G7]heart to [C]fear
And [G]grace my fears re[D]lieved
How [G]precious did that [G7]grace ap[C]pear
The [G]hour I [D]first be[G]lieved

Chorus
My [C]chains are gone, I've been set [G]free
My God, my [Em]Savior has ransomed [D]me
And like a [C]flood His mercy [G]reigns
Unending [Em]love, a[D]mazing [G]grace`,
}
