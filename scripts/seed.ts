import { createClient } from '@supabase/supabase-js'
import { TEAMS, generateGroupMatches, generateKnockoutMatches, AWARD_CATEGORIES, AWARD_OPTIONS } from '../lib/seed-data'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

async function seed() {
  console.log('🌱 Seeding World Cup 2026 data...\n')

  console.log('🗑️ Clearing existing predictions and matches...')
  await supabase.from('predictions').delete().neq('id', 0)
  await supabase.from('matches').delete().neq('id', 0)
  await supabase.from('teams').delete().neq('id', 0)

  // 1. Upsert all 48 teams
  console.log('⚽ Inserting 48 teams...')
  const { data: insertedTeams, error: teamErr } = await supabase
    .from('teams')
    .insert(TEAMS.map(t => ({
      name: t.name, code: t.code, flag: t.flag,
      group_letter: t.group_letter, fun_fact: t.fun_fact
    })))
    .select()

  if (teamErr) { console.error('Team error:', teamErr); return }
  console.log(`  ✅ ${insertedTeams.length} teams inserted\n`)

  // 2. Insert matches from parsed_matches.json
  console.log('📅 Reading matches from parsed_matches.json...')
  const fs = require('fs')
  const path = require('path')
  const parsedMatches = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'parsed_matches.json'), 'utf-8'))
  
  const nameMap: Record<string, string> = {
    'EEUU': 'Estados Unidos',
    'Catar': 'Qatar',
    'Holanda': 'Países Bajos',
    'Congo Democrático': 'RD Congo',
    'Curasao': 'Curazao'
  }

  let matchCount = 0
  for (const m of parsedMatches) {
    let phase = 'groups'
    let group_name = null
    let multiplier = 1
    
    if (m.phaseRaw.startsWith('Grupo')) {
      phase = 'groups'
      group_name = m.phaseRaw.replace('Grupo ', '').trim()
    } else if (m.phaseRaw === 'Ronda de 32') {
      phase = 'round_of_16'
      group_name = '16avos'
    } else if (m.phaseRaw === 'Octavos de final') {
      phase = 'round_of_16'
      group_name = 'Octavos'
    } else if (m.phaseRaw === 'Cuartos de final') {
      phase = 'quarter'
      group_name = 'Cuartos'
    } else if (m.phaseRaw === 'Semifinales') {
      phase = 'semi'
      group_name = 'Semis'
      multiplier = 2
    } else if (m.phaseRaw === 'Partido por el tercer puesto') {
      phase = 'third_place'
      group_name = '3º Puesto'
      multiplier = 2
    } else if (m.phaseRaw === 'Final') {
      phase = 'final'
      group_name = 'Final'
      multiplier = 3
    }

    let home_team_id = null
    let away_team_id = null
    
    if (phase === 'groups') {
      const mappedHome = nameMap[m.home] || m.home
      const mappedAway = nameMap[m.away] || m.away
      
      const homeTeam = insertedTeams.find((t: any) => t.name === mappedHome)
      const awayTeam = insertedTeams.find((t: any) => t.name === mappedAway)
      
      if (!homeTeam || !awayTeam) {
        console.warn(`  ⚠️ Skipping match, could not find team ID for ${m.home} vs ${m.away}`);
        continue;
      }
      home_team_id = homeTeam.id
      away_team_id = awayTeam.id
    }

    const { error } = await supabase.from('matches').insert({
      home_team_id, 
      away_team_id,
      phase, 
      group_name,
      match_date: m.isoDate, 
      status: 'scheduled',
      multiplier,
      locked: false
    })
    
    if (!error) matchCount++
    else console.error('Match insert error:', error)
  }
  console.log(`  ✅ ${matchCount} matches inserted from parsed_matches.json\n`)

  await supabase.from('award_options').delete().neq('id', 0)
  await supabase.from('award_categories').delete().neq('id', 0)

  // 3. Insert award categories
  console.log('🏆 Inserting award categories...')
  const { data: insertedAwards, error: awardErr } = await supabase
    .from('award_categories')
    .insert(AWARD_CATEGORIES)
    .select()
  if (awardErr) console.error('Award error:', awardErr)
  else console.log(`  ✅ ${insertedAwards.length} award categories\n`)

  // 4. Insert award options
  console.log('👤 Inserting award options...')
  let optionCount = 0
  for (const cat of insertedAwards || []) {
    const options = AWARD_OPTIONS[cat.name]
    if (!options) continue
    for (const opt of options) {
      const { error } = await supabase.from('award_options').insert({
        category_id: cat.id, name: opt.name,
        country: opt.country, flag: opt.flag
      })
      if (!error) optionCount++
    }
  }
  console.log(`  ✅ ${optionCount} award options inserted\n`)

  console.log('🎉 Seeding complete!')
}

seed().catch(console.error)
