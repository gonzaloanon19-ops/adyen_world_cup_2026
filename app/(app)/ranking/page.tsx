import { createServerClient } from '@/lib/supabase-server'
import { Trophy, Medal, Target, Crosshair, Award } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function RankingPage() {
  const supabase = createServerClient()

  const { data: profiles } = await supabase.from('profiles').select('*').eq('is_simulated', false)
  const { data: predictions } = await supabase.from('predictions').select('*')
  const { data: awardPreds } = await supabase.from('award_predictions').select('*')

  const ranking = (profiles || []).map(p => {
    const userPreds = predictions?.filter(pr => pr.user_id === p.id) || []
    const userAwards = awardPreds?.filter(pr => pr.user_id === p.id) || []

    const match_points = userPreds.reduce((acc, pr) => acc + (pr.points || 0), 0)
    const award_points = userAwards.reduce((acc, pr) => acc + (pr.points || 0), 0)
    const total_points = match_points + award_points
    const exact_count = userPreds.filter(pr => pr.exact === 1).length
    const close_count = userPreds.filter(pr => pr.close === 1).length
    const winner_count = userPreds.filter(pr => pr.winner === 1).length

    return { ...p, total_points, match_points, award_points, exact_count, close_count, winner_count }
  })

  ranking.sort((a, b) => {
    if (b.total_points !== a.total_points) return b.total_points - a.total_points
    if (b.exact_count !== a.exact_count) return b.exact_count - a.exact_count
    if (b.close_count !== a.close_count) return b.close_count - a.close_count
    if (b.winner_count !== a.winner_count) return b.winner_count - a.winner_count
    return a.name.localeCompare(b.name)
  })

  const medalColors = ['text-yellow-400', 'text-gray-400', 'text-amber-600']
  const medalBgs = ['bg-yellow-400/10 border-yellow-400/20', 'bg-gray-400/10 border-gray-400/20', 'bg-amber-600/10 border-amber-600/20']

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Trophy className="w-8 h-8 text-adyen-green" />
        <h1 className="text-3xl font-black">Ranking Global</h1>
      </div>

      {/* Top 3 Podium */}
      {ranking.length >= 3 && (
        <div className="grid grid-cols-3 gap-3">
          {[1, 0, 2].map(idx => {
            const user = ranking[idx]
            if (!user) return null
            const isFirst = idx === 0
            return (
              <div key={user.id} className={`glass-card p-4 flex flex-col items-center text-center border ${medalBgs[idx]} ${isFirst ? 'order-2 -mt-4' : idx === 1 ? 'order-1 mt-2' : 'order-3 mt-2'}`}>
                <span className="text-3xl mb-1">{user.avatar}</span>
                <Medal className={`w-6 h-6 ${medalColors[idx]} mb-1`} />
                <p className="font-bold text-sm truncate w-full">{user.name}</p>
                <p className="text-2xl font-black text-adyen-green">{user.total_points}</p>
                <p className="text-[10px] text-gray-500">pts</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Full Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-black/30 text-[10px] uppercase tracking-widest text-gray-500">
                <th className="p-3 w-12 text-center">#</th>
                <th className="p-3">Jugador</th>
                <th className="p-3 text-center">Puntos</th>
                <th className="p-3 text-center hidden sm:table-cell text-xs">
                  Partidos
                </th>
                <th className="p-3 text-center hidden sm:table-cell text-xs">
                  Premios
                </th>
                <th className="p-3 text-center hidden md:table-cell text-xs">
                  Exactos
                </th>
                <th className="p-3 text-center hidden md:table-cell text-xs">
                  Cercanos
                </th>
                <th className="p-3 text-center hidden md:table-cell text-xs">
                  Ganadores
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ranking.map((user, i) => (
                <tr key={user.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-3 text-center font-black text-gray-600">
                    {i < 3 ? <Medal className={`w-5 h-5 mx-auto ${medalColors[i]}`} /> : i + 1}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{user.avatar}</span>
                      <span className="font-bold">{user.name}</span>
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    <span className="text-lg font-black text-adyen-green">{user.total_points}</span>
                  </td>
                  <td className="p-3 text-center hidden sm:table-cell text-gray-400">{user.match_points}</td>
                  <td className="p-3 text-center hidden sm:table-cell text-gray-400">{user.award_points}</td>
                  <td className="p-3 text-center hidden md:table-cell font-mono text-gray-400">{user.exact_count}</td>
                  <td className="p-3 text-center hidden md:table-cell font-mono text-gray-400">{user.close_count}</td>
                  <td className="p-3 text-center hidden md:table-cell font-mono text-gray-400">{user.winner_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
