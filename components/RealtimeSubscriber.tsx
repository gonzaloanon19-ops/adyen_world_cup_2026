"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function RealtimeSubscriber() {
  const router = useRouter()

  useEffect(() => {
    // We subscribe to all changes in matches, predictions, and award_results
    const channel = supabase.channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches' },
        () => {
          // When a match scores a goal or finishes, refresh server components
          router.refresh()
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'predictions' },
        () => {
          // When predictions get new points, refresh ranking
          router.refresh()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'award_results' },
        () => {
          // When admin sets award winners, refresh awards page
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [router])

  return null // Invisible component
}
