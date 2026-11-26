import Link from 'next/link'
import { Music2 } from 'lucide-react'
import { SignOutButton } from '@/components/sign-out-button'

export function AppHeader({ name, children }: { name?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Music2 className="size-4" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">TransposeLive</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {children}
          {name !== undefined && <SignOutButton name={name} />}
        </div>
      </div>
    </header>
  )
}
