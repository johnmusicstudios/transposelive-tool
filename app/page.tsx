import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { listSongs } from '@/app/actions/songs'
import { AppHeader } from '@/components/app-header'
import { SongLibrary } from '@/components/song-library'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const songs = await listSongs()

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader name={session.user.name} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 md:py-10">
        <SongLibrary
          songs={songs.map((s) => ({ ...s, updatedAt: s.updatedAt.toISOString() }))}
        />
      </main>
    </div>
  )
}
