import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getSong } from '@/app/actions/songs'
import { SongWorkspace } from '@/components/song-workspace'

export default async function SongPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ mode?: string }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const { id } = await params
  const { mode } = await searchParams
  const songId = Number(id)
  if (!Number.isInteger(songId)) notFound()

  const song = await getSong(songId)
  if (!song) notFound()

  return (
    <SongWorkspace
      key={song.id}
      initialMode={mode === 'edit' ? 'edit' : 'play'}
      song={{
        id: song.id,
        title: song.title,
        artist: song.artist,
        originalKey: song.originalKey,
        content: song.content,
      }}
    />
  )
}
