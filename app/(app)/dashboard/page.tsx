import { getSession } from '../../actions/auth'
import { createServerClient } from '@/lib/supabase-server'
import MatchList from './MatchList'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await getSession()
  if (!session) return null

  const supabase = createServerClient()

  const { data: matches } = await supabase
    .from('matches')
    .select('*, home_team:home_team_id(*), away_team:away_team_id(*)')
    .order('match_date', { ascending: true })

  const { data: predictions } = await supabase
    .from('predictions')
    .select('*')
    .eq('user_id', session.id)

  const { count: awardsCount } = await supabase
    .from('award_predictions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', session.id)

  const { count: awardsTotal } = await supabase
    .from('award_categories')
    .select('*', { count: 'exact', head: true })

  // Group matches by group_name
  const grouped: Record<string, any[]> = {}
  for (const m of matches || []) {
    const key = m.group_name || m.phase
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(m)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black mb-1">
          Hola, {session.name} <span className="text-3xl">{session.avatar}</span>
        </h1>
        <p className="text-gray-500 text-sm">
          Rellena tus predicciones. Máximo 2 personas por resultado exacto.
        </p>
      </div>

      {((predictions?.length || 0) < (matches?.length || 0) || (awardsCount || 0) < (awardsTotal || 0)) && (
        <div className="bg-orange-500/10 border border-orange-500/30 text-orange-400 p-4 rounded-xl flex items-start sm:items-center gap-3">
          <span className="text-2xl mt-1 sm:mt-0">⚠️</span>
          <div>
            <p className="font-bold text-sm">Tu inscripción está incompleta</p>
            <p className="text-xs opacity-80">
              Debes rellenar todos los partidos y elegir todos los premios especiales para poder competir. 
              {((predictions?.length || 0) < (matches?.length || 0)) ? ' Te faltan partidos.' : ''}
              {((awardsCount || 0) < (awardsTotal || 0)) ? ' Te faltan premios.' : ''}
            </p>
          </div>
        </div>
      )}

      <MatchList
        groupedMatches={grouped}
        initialPredictions={predictions || []}
        userId={session.id}
        totalMatches={matches?.length || 0}
      />
    </div>
  )
}
