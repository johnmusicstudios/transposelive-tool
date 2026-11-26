'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'

export function SignOutButton({ name }: { name: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        await authClient.signOut()
        router.push('/sign-in')
        router.refresh()
      }}
    >
      <span className="hidden max-w-32 truncate text-muted-foreground md:inline">{name}</span>
      <LogOut className="size-4" aria-hidden="true" />
      <span className="sr-only">Sign out</span>
    </Button>
  )
}
