"use server"

import { createServerClient } from '@/lib/supabase-server'
import { getSession } from './auth'

export async function savePrediction(matchId: number, homeScore: number, awayScore: number) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()

  // Check match is not locked
  const { data: match } = await supabase.from('matches').select('locked').eq('id', matchId).single()
  if (match?.locked) return { error: 'Partido bloqueado' }

  // DB trigger enforces max 2 users per result
  const { data, error } = await supabase
    .from('predictions')
    .upsert({
      user_id: session.id,
      match_id: matchId,
      home_score: homeScore,
      away_score: awayScore
    }, { onConflict: 'user_id,match_id' })
    .select()

  if (error) {
    if (error.message.includes('Haber corrido antes')) {
      return { error: 'Resultado agotado. Haber corrido antes.' }
    }
    return { error: error.message || 'Error al guardar' }
  }

  return { success: true, data }
}

export async function checkAvailability(matchId: number, homeScore: number, awayScore: number) {
  const session = await getSession()
  if (!session) return { available: false, remaining: 0 }

  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('predictions')
    .select('user_id')
    .eq('match_id', matchId)
    .eq('home_score', homeScore)
    .eq('away_score', awayScore)

  if (error) return { available: false, remaining: 0 }

  const isMine = data.some(p => p.user_id === session.id)
  if (isMine) return { available: true, remaining: 2 - data.length + 1 }

  const remaining = 2 - data.length
  return { available: remaining > 0, remaining: Math.max(remaining, 0) }
}

export async function randomFillPredictions() {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const { data: matches } = await supabase.from('matches').select('id').eq('locked', false)
  if (!matches) return { error: 'No hay partidos' }

  const popular = [[1,0],[0,1],[2,1],[1,2],[1,1],[2,0],[0,2],[0,0],[3,1],[1,3],[2,2],[3,0],[0,3],[3,2],[2,3]]
  let filled = 0

  for (const match of matches) {
    const { data: existing } = await supabase
      .from('predictions').select('id')
      .eq('match_id', match.id).eq('user_id', session.id).single()
    if (existing) continue

    let saved = false
    let attempts = 0
    while (!saved && attempts < 20) {
      let h: number, a: number
      if (Math.random() > 0.25) {
        const p = popular[Math.floor(Math.random() * popular.length)]
        h = p[0]; a = p[1]
      } else {
        h = Math.floor(Math.random() * 4)
        a = Math.floor(Math.random() * 4)
      }
      const res = await savePrediction(match.id, h, a)
      if (res.success) { saved = true; filled++ }
      attempts++
    }
  }

  return { success: true, filled }
}

export async function removeAllPredictions() {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  
  // We should only remove predictions where the match is NOT locked.
  const { data: unlockedMatches } = await supabase.from('matches').select('id').eq('locked', false)
  if (!unlockedMatches || unlockedMatches.length === 0) return { success: true }
  
  const matchIds = unlockedMatches.map(m => m.id)
  
  const { error } = await supabase
    .from('predictions')
    .delete()
    .eq('user_id', session.id)
    .in('match_id', matchIds)
    
  if (error) return { error: error.message }
  return { success: true }
}

export async function randomFillSinglePrediction(matchId: number) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const { data: match } = await supabase.from('matches').select('locked').eq('id', matchId).single()
  if (!match || match.locked) return { error: 'Partido bloqueado o no existe' }

  const popular = [[1,0],[0,1],[2,1],[1,2],[1,1],[2,0],[0,2],[0,0],[3,1],[1,3],[2,2],[3,0],[0,3],[3,2],[2,3]]

  let saved = false
  let attempts = 0
  let finalH = 0, finalA = 0
  while (!saved && attempts < 20) {
    let h: number, a: number
    if (Math.random() > 0.25) {
      const p = popular[Math.floor(Math.random() * popular.length)]
      h = p[0]; a = p[1]
    } else {
      h = Math.floor(Math.random() * 4)
      a = Math.floor(Math.random() * 4)
    }
    const res = await savePrediction(matchId, h, a)
    if (res.success) { 
      saved = true
      finalH = h
      finalA = a
    }
    attempts++
  }

  if (!saved) return { error: 'No se pudo encontrar resultado disponible' }
  return { success: true, home: finalH, away: finalA }
}

export async function saveAwardPrediction(categoryId: number, optionId: number) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const { error } = await supabase
    .from('award_predictions')
    .upsert({
      user_id: session.id,
      category_id: categoryId,
      option_id: optionId,
    }, { onConflict: 'user_id,category_id' })

  if (error) return { error: error.message }
  return { success: true }
}

export async function saveAwardPredictionText(categoryId: number, predictedText: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const cleanText = predictedText.trim()
  if (!cleanText) return { error: 'El nombre no puede estar vacío' }

  // Case-insensitive search for existing option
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

  const { error } = await supabase
    .from('award_predictions')
    .upsert({
      user_id: session.id,
      category_id: categoryId,
      option_id: optionId,
    }, { onConflict: 'user_id,category_id' })

  if (error) return { error: error.message }
  return { success: true }
}

export async function randomFillAwards() {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const supabase = createServerClient()
  const { data: categories } = await supabase.from('award_categories').select('id')
  if (!categories) return { error: 'No categories' }

  for (const cat of categories) {
    const { data: options } = await supabase
      .from('award_options').select('id').eq('category_id', cat.id)
    if (!options || options.length === 0) continue

    const randomOpt = options[Math.floor(Math.random() * options.length)]
    await saveAwardPrediction(cat.id, randomOpt.id)
  }

  return { success: true }
}
