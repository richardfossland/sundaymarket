'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Player } from '@/types/game'
import { mergeRow, type RowChange } from './live-rows'

/**
 * Spillerlista for en økt, holdt fersk uten å hente den på nytt ved hver
 * endring: raden som følger med sanntidsmeldingen flettes rett inn. Hele lista
 * hentes bare ved oppstart, når kanalen kobler til (igjen) og når fanen vises
 * igjen, så en tapt melding aldri blir stående.
 *
 * `topic` må være unikt per skjermtype.
 */
export function useLivePlayers(sessionId: string, topic: string, enabled = true): Player[] {
  const [players, setPlayers] = useState<Player[]>([])

  useEffect(() => {
    if (!sessionId || !enabled) return
    const supabase = createClient()
    let alive = true
    let fetching = false
    let again = false
    // Endringer som kommer mens lista hentes, legges oppå svaret.
    let during: RowChange<Player>[] = []

    const load = async () => {
      if (fetching) {
        again = true
        return
      }
      fetching = true
      during = []
      const { data } = await supabase.from('players').select('*').eq('session_id', sessionId).order('created_at')
      fetching = false
      if (!alive) return
      if (data) setPlayers(during.reduce(mergeRow, data as Player[]))
      if (again) {
        again = false
        void load()
      }
    }

    void load()
    const channel = supabase
      .channel(`${topic}-${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'market', table: 'players', filter: `session_id=eq.${sessionId}` }, (p) => {
        const change = p as unknown as RowChange<Player>
        if (fetching) during.push(change)
        setPlayers((cur) => mergeRow(cur, change))
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void load()
      })
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
      void supabase.removeChannel(channel)
    }
  }, [sessionId, topic, enabled])

  return players
}
