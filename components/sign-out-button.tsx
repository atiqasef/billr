'use client'

import { useState } from 'react'
import { signOut } from '@/lib/auth-client'
import { useRouter } from 'next/navigation'
import { LogOut, Loader2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

export function SignOutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleSignOut() {
    setLoading(true)
    try {
      await signOut()
      router.push('/login')
      router.refresh()
      // loading stays true — spinner persists through redirect
    } catch {
      setLoading(false)
    }
  }

  return (
    <DropdownMenuItem
      onClick={handleSignOut}
      disabled={loading}
      className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
    >
      {loading
        ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        : <LogOut  className="h-4 w-4 mr-2" />
      }
      {loading ? 'Signing out...' : 'Sign out'}
    </DropdownMenuItem>
  )
}
