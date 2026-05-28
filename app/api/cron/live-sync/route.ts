import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { calculatePointsForMatch } from '@/app/actions/admin'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  // Validate CRON_SECRET if it exists, but allow local testing in development
  const authHeader = request.headers.get('authorization')
  const { searchParams } = new URL(request.url)
  const isSimulation = searchParams.get('simulate') === 'true'

  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    // Only allow simulate bypass in development mode
    if (!(isSimulation && process.env.NODE_ENV === 'development')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }


  // Use service role key to bypass RLS in the cron job
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const now = new Date()

  // 1. AUTO-LOCK MATCHES: Find scheduled matches whose time has passed
  const { data: toLock } = await supabase
    .from('matches')
    .select('id, match_date, status')
    .eq('status', 'scheduled')
    .eq('locked', false)
    .lte('match_date', now.toISOString())

  if (toLock && toLock.length > 0) {
    for (const m of toLock) {
      await supabase
        .from('matches')
        .update({ 
          locked: true, 
          status: 'live',
          home_score: 0,
          away_score: 0
        })
        .eq('id', m.id)
        
      console.log(`Locked match ${m.id} and set to live`)
    }
  }

  // 2. LIVE SYNC / SIMULATION: Handle live matches
  const { data: liveMatches } = await supabase
    .from('matches')
    .select('id, home_score, away_score, match_date, home_team:home_team_id(code), away_team:away_team_id(code)')
    .eq('status', 'live')

  if (liveMatches && liveMatches.length > 0) {
    // If not simulating and we have an API key, fetch real data once for all live matches
    let apiMatches: any[] = []
    if (!isSimulation && process.env.FOOTBALL_API_KEY) {
      try {
        // We fetch today's matches for the World Cup (Competition Code: 'WC')
        // Replace 'WC' with another code (e.g. 'EC' or 'CL') if testing with other tournaments
        const today = now.toISOString().split('T')[0]
        const res = await fetch(`https://api.football-data.org/v4/competitions/WC/matches?dateFrom=${today}&dateTo=${today}`, {
          headers: { 'X-Auth-Token': process.env.FOOTBALL_API_KEY }
        })
        if (res.ok) {
          const data = await res.json()
          apiMatches = data.matches || []
        } else {
          console.error('API Error:', await res.text())
        }
      } catch (e) {
        console.error('Fetch failed:', e)
      }
    }

    for (const m of liveMatches) {
      let home = m.home_score || 0
      let away = m.away_score || 0
      let status = 'live'

      if (isSimulation) {
        // Simulation logic: randomly increment goals, end match after 3 mins
        const matchStart = new Date(m.match_date + (m.match_date.endsWith('Z') ? '' : 'Z')).getTime()
        const diffMins = (now.getTime() - matchStart) / 60000

        if (diffMins > 3) {
          // Finish the match after 3 "simulation" minutes
          status = 'finished'
        } else {
          // 15% chance to score a goal per cron run per team
          if (Math.random() < 0.15) home++
          if (Math.random() < 0.15) away++
        }

        // Update DB
        await supabase
          .from('matches')
          .update({ home_score: home, away_score: away, status })
          .eq('id', m.id)

        // Calculate real-time points!
        await calculatePointsForMatch(m.id, home, away)
      } else if (process.env.FOOTBALL_API_KEY) {
        // REAL API INTEGRATION
        // Find the match in the API data by comparing team codes (tla)
        // Note: The FIFA code in our DB (e.g. 'ESP') should match the 'tla' in football-data.org
        const homeCode = (m.home_team as any)?.code
        const awayCode = (m.away_team as any)?.code
        
        const realMatch = apiMatches.find((am: any) => 
          am.homeTeam?.tla === homeCode && am.awayTeam?.tla === awayCode
        )

        if (realMatch) {
          if (realMatch.score?.fullTime?.home !== null) {
            home = realMatch.score.fullTime.home
            away = realMatch.score.fullTime.away
          }
          if (realMatch.status === 'FINISHED' || realMatch.status === 'AWARDED') {
            status = 'finished'
          }

          // Only update if something changed
          if (home !== m.home_score || away !== m.away_score || status !== 'live') {
            await supabase
              .from('matches')
              .update({ home_score: home, away_score: away, status })
              .eq('id', m.id)

            await calculatePointsForMatch(m.id, home, away)
          }
        }
      }
    }
  }

  return NextResponse.json({ 
    success: true, 
    locked: toLock?.length || 0,
    liveUpdated: liveMatches?.length || 0,
    simulated: isSimulation
  })
}
