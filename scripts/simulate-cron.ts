import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabase = createClient(supabaseUrl!, supabaseKey!)

async function calculatePointsForMatch(matchId: number, realH: number, realA: number) {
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

async function run() {
  console.log('--- PREPARING SIMULATION ---')
  const { data: matches } = await supabase.from('matches').select('id, match_date, status').eq('status', 'scheduled').limit(1)
  
  if (matches && matches.length > 0) {
    const m = matches[0]
    await supabase.from('matches').update({ match_date: new Date(Date.now() - 1000).toISOString(), locked: false }).eq('id', m.id)
    console.log(`Updated match ${m.id} date to NOW so it gets picked up.`)
  }

  const now = new Date()

  // 1. Lock matches
  const { data: toLock } = await supabase.from('matches').select('id').eq('status', 'scheduled').eq('locked', false).lte('match_date', now.toISOString())
  if (toLock && toLock.length > 0) {
    for (const m of toLock) {
      await supabase.from('matches').update({ locked: true, status: 'live', home_score: 0, away_score: 0 }).eq('id', m.id)
      console.log(`Locked match ${m.id} and set to live`)
    }
  }

  // 2. Simulate live goals
  const { data: liveMatches } = await supabase.from('matches').select('*').eq('status', 'live')
  if (liveMatches && liveMatches.length > 0) {
    for (const m of liveMatches) {
      let home = m.home_score || 0
      let away = m.away_score || 0
      
      const matchStart = new Date(m.match_date + (m.match_date.endsWith('Z') ? '' : 'Z')).getTime()
      const diffMins = (now.getTime() - matchStart) / 60000

      let status = 'live'
      console.log(`Match ${m.id} diffMins: ${diffMins}`)
      // To test quickly, we finish it if diff is > 0.5 mins
      if (diffMins > 0.5) {
        status = 'finished'
        console.log(`Match ${m.id} FINISHED.`)
      } else {
        home += Math.floor(Math.random() * 2)
        away += Math.floor(Math.random() * 2)
        console.log(`Match ${m.id} LIVE. Goal! ${home}-${away}`)
      }

      await supabase.from('matches').update({ home_score: home, away_score: away, status }).eq('id', m.id)
      await calculatePointsForMatch(m.id, home, away)
    }
  }

  console.log('--- SIMULATION DONE ---')
}

run()
