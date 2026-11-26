'use server'

import { and, desc, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { songs } from '@/lib/db/schema'
import { KEY_OPTIONS, SAMPLE_SONG } from '@/lib/music'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function listSongs() {
  const userId = await getUserId()
  return db
    .select({
      id: songs.id,
      title: songs.title,
      artist: songs.artist,
      originalKey: songs.originalKey,
      updatedAt: songs.updatedAt,
    })
    .from(songs)
    .where(eq(songs.userId, userId))
    .orderBy(desc(songs.updatedAt))
}

export async function getSong(id: number) {
  const userId = await getUserId()
  const [song] = await db
    .select()
    .from(songs)
    .where(and(eq(songs.id, id), eq(songs.userId, userId)))
    .limit(1)
  return song ?? null
}

export async function createSong(sample = false) {
  const userId = await getUserId()
  const [song] = await db
    .insert(songs)
    .values(sample ? { userId, ...SAMPLE_SONG } : { userId, title: 'Untitled song', content: '' })
    .returning({ id: songs.id })
  revalidatePath('/')
  redirect(sample ? `/songs/${song.id}` : `/songs/${song.id}?mode=edit`)
}

export type SongInput = {
  title: string
  artist: string
  originalKey: string
  content: string
}

export async function updateSong(id: number, input: SongInput) {
  const userId = await getUserId()
  const title = String(input.title ?? '').trim().slice(0, 200) || 'Untitled song'
  const artist = String(input.artist ?? '').trim().slice(0, 200)
  const originalKey = KEY_OPTIONS.includes(input.originalKey) ? input.originalKey : 'C'
  const content = String(input.content ?? '').slice(0, 50_000)

  const [updated] = await db
    .update(songs)
    .set({ title, artist, originalKey, content, updatedAt: new Date() })
    .where(and(eq(songs.id, id), eq(songs.userId, userId)))
    .returning({ id: songs.id, updatedAt: songs.updatedAt })
  if (!updated) throw new Error('Song not found')
  revalidatePath('/')
  revalidatePath(`/songs/${id}`)
  return { updatedAt: updated.updatedAt.toISOString() }
}

export async function deleteSong(id: number) {
  const userId = await getUserId()
  await db.delete(songs).where(and(eq(songs.id, id), eq(songs.userId, userId)))
  revalidatePath('/')
  redirect('/')
}
