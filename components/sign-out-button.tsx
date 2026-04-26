'use client'

import { signOut } from '@/lib/auth-client'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

export function SignOutButton() {
  const router = useRouter()

  async function handleSignOut() {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <DropdownMenuItem
      onClick={handleSignOut}
      className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
    >
      <LogOut className="h-4 w-4 mr-2" />
      Sign out
    </DropdownMenuItem>
  )
}