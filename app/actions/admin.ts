"use server"

import { createServerClient } from '@/lib/supabase-server'
import { getSession } from './auth'
import { revalidatePath } from 'next/cache'

export async function setMatchResult(matchId: number, homeScore: number, awayScore: number) {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()

  await supabase
    .from('matches')
    .update({ home_score: homeScore, away_score: awayScore, status: 'finished', locked: true })
    .eq('id', matchId)

  await calculatePointsForMatch(matchId, homeScore, awayScore)
  revalidatePath('/ranking')
  return { success: true }
}

export async function lockMatch(matchId: number) {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  await supabase.from('matches').update({ locked: true }).eq('id', matchId)
  return { success: true }
}

export async function unlockMatch(matchId: number) {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  await supabase.from('matches').update({ locked: false }).eq('id', matchId)
  return { success: true }
}

export async function lockAllGroupMatches() {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  await supabase.from('matches').update({ locked: true }).eq('phase', 'groups')
  return { success: true }
}

export async function setAwardResultText(categoryId: number, resultText: string) {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const cleanText = resultText.trim()
  if (!cleanText) return { error: 'El nombre no puede estar vacío' }

  let { data: existingOptions } = await supabase
    .from('award_options')
    .select('id, name')
    .eq('category_id', categoryId)

  let optionId = null
  if (existingOptions) {
    const found = existingOptions.find(o => o.name.toLowerCase() === cleanText.toLowerCase())
    if (found) optionId = found.id
  }

  if (!optionId) {
    const { data: newOption, error: createErr } = await supabase
      .from('award_options')
      .insert({ category_id: categoryId, name: cleanText, country: null, flag: null })
      .select('id')
      .single()
    if (createErr) return { error: 'Error al crear opción' }
    optionId = newOption.id
  }

  // Upsert award result
  await supabase.from('award_results').upsert({
    category_id: categoryId,
    option_id: optionId,
    set_by: session.id,
  }, { onConflict: 'category_id' })

  // Get points for this category
  const { data: cat } = await supabase.from('award_categories').select('points').eq('id', categoryId).single()
  const pts = cat?.points || 5

  // Reset all award predictions for this category to 0
  await supabase.from('award_predictions').update({ points: 0 }).eq('category_id', categoryId)

  // Give points to those who guessed correctly
  await supabase.from('award_predictions').update({ points: pts })
    .eq('category_id', categoryId).eq('option_id', optionId)

  revalidatePath('/ranking')
  return { success: true }
}

export async function updateFunFact(matchId: number, field: string, value: string) {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  await supabase.from('matches').update({ [field]: value }).eq('id', matchId)
  return { success: true }
}

export async function recalculateAllPoints() {
  const session = await getSession()
  if (!session?.is_admin) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const { data: activeMatches } = await supabase
    .from('matches')
    .select('id, home_score, away_score')
    .in('status', ['finished', 'live'])

  if (!activeMatches) return { error: 'No active matches' }

  for (const m of activeMatches) {
    if (m.home_score !== null && m.away_score !== null) {
      await calculatePointsForMatch(m.id, m.home_score, m.away_score)
    }
  }

  revalidatePath('/ranking')
  return { success: true }
}

export async function calculatePointsForMatch(matchId: number, realH: number, realA: number) {
  const supabase = createServerClient()
  const { data: match } = await supabase.from('matches').select('multiplier').eq('id', matchId).single()
  const mult = match?.multiplier || 1

  const { data: preds } = await supabase.from('predictions').select('*').eq('match_id', matchId)
  if (!preds || preds.length === 0) return

  const realWinner = realH > realA ? 'h' : realA > realH ? 'a' : 'd'
  let closestDist = 999
  let hasExact = false

  const computed = preds.map(p => {
    const predWinner = p.home_score > p.away_score ? 'h' : p.away_score > p.home_score ? 'a' : 'd'
    let exact = 0, winner = 0, points = 0, dist = 999

    if (p.home_score === realH && p.away_score === realA) {
      exact = 1; points = 5 * mult; hasExact = true
    } else if (realWinner === predWinner) {
      winner = 1; points = 1 * mult
      dist = Math.abs(p.home_score - realH) + Math.abs(p.away_score - realA)
      if (dist < closestDist) closestDist = dist
    }

    return { ...p, exact, winner, points, dist, close: 0 }
  })

  // Rule: if nobody got the exact score, the closest prediction(s) get 2 points
  if (!hasExact && closestDist < 999) {
    for (const p of computed) {
      if (p.winner === 1 && p.dist === closestDist) {
        p.close = 1; p.points = 2 * mult
      }
    }
  }

  for (const p of computed) {
    await supabase.from('predictions').update({
      points: p.points, exact: p.exact, close: p.close, winner: p.winner
    }).eq('id', p.id)
  }
}
