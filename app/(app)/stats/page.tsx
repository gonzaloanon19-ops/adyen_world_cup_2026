import { createServerClient } from '@/lib/supabase-server'
import { BarChart3, Target, Crown, AlertTriangle, Sparkles } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function StatsPage() {
  const supabase = createServerClient()

  const { data: profiles } = await supabase.from('profiles').select('*').eq('is_simulated', false)
  const { data: predictions } = await supabase.from('predictions').select('*')
  const { data: awardPreds } = await supabase.from('award_predictions').select('*, option:option_id(name, flag)')

  if (!profiles || !predictions) return <div className="text-gray-500">Cargando estadísticas...</div>

  // Most exacts
  const exactsByUser = profiles.map(p => ({
    ...p,
    exacts: predictions.filter(pr => pr.user_id === p.id && pr.exact === 1).length
  })).sort((a, b) => b.exacts - a.exacts)
  const mostExacts = exactsByUser[0]

  // Most risky (highest avg predicted goals)
  const riskyUser = profiles.map(p => {
    const userPreds = predictions.filter(pr => pr.user_id === p.id)
    const avgGoals = userPreds.length > 0
      ? userPreds.reduce((acc, pr) => acc + pr.home_score + pr.away_score, 0) / userPreds.length
      : 0
    return { ...p, avgGoals }
  }).sort((a, b) => b.avgGoals - a.avgGoals)[0]

  // Farolillo rojo (lowest points)
  const lowestUser = profiles.map(p => ({
    ...p,
    pts: predictions.filter(pr => pr.user_id === p.id).reduce((a, pr) => a + (pr.points || 0), 0)
  })).sort((a, b) => a.pts - b.pts)[0]

  // Most popular result
  const resultCounts: Record<string, number> = {}
  predictions.forEach(pr => {
    const key = `${pr.home_score}-${pr.away_score}`
    resultCounts[key] = (resultCounts[key] || 0) + 1
  })
  const sortedResults = Object.entries(resultCounts).sort((a, b) => b[1] - a[1])
  const topResult = sortedResults[0]

  // Rey del 1-0
  const reyDelUnoACero = profiles.map(p => ({
    ...p,
    count: predictions.filter(pr => pr.user_id === p.id && ((pr.home_score === 1 && pr.away_score === 0) || (pr.home_score === 0 && pr.away_score === 1))).length
  })).sort((a, b) => b.count - a.count)[0]

  const stats = [
    {
      title: '🎯 Visionario',
      subtitle: 'Más resultados exactos',
      value: mostExacts ? `${mostExacts.avatar} ${mostExacts.name}` : '-',
      detail: mostExacts ? `${mostExacts.exacts} exactos` : '',
      color: 'text-adyen-green',
    },
    {
      title: '🔥 El Más Arriesgado',
      subtitle: 'Mayor promedio de goles predichos',
      value: riskyUser ? `${riskyUser.avatar} ${riskyUser.name}` : '-',
      detail: riskyUser ? `${riskyUser.avgGoals.toFixed(1)} goles/partido` : '',
      color: 'text-orange-400',
    },
    {
      title: '🏮 Farolillo Rojo',
      subtitle: 'Menos puntos hasta ahora',
      value: lowestUser ? `${lowestUser.avatar} ${lowestUser.name}` : '-',
      detail: lowestUser ? `${lowestUser.pts} pts` : '',
      color: 'text-red-400',
    },
    {
      title: '📊 Resultado Estrella',
      subtitle: 'El resultado más elegido',
      value: topResult ? topResult[0] : '-',
      detail: topResult ? `Elegido ${topResult[1]} veces` : '',
      color: 'text-purple-400',
    },
    {
      title: '👑 Rey del 1-0',
      subtitle: 'Quien más apuesta por la mínima',
      value: reyDelUnoACero ? `${reyDelUnoACero.avatar} ${reyDelUnoACero.name}` : '-',
      detail: reyDelUnoACero ? `${reyDelUnoACero.count} veces` : '',
      color: 'text-yellow-400',
    },
    {
      title: '🧠 El Estratega',
      subtitle: 'Mejor ratio de puntos por partido',
      value: (() => {
        const best = profiles.map(p => {
          const userPreds = predictions.filter(pr => pr.user_id === p.id)
          const pts = userPreds.reduce((a, pr) => a + (pr.points || 0), 0)
          const ratio = userPreds.length > 0 ? pts / userPreds.length : 0
          return { ...p, ratio }
        }).sort((a, b) => b.ratio - a.ratio)[0]
        return best ? `${best.avatar} ${best.name}` : '-'
      })(),
      detail: '',
      color: 'text-cyan-400',
    },
  ]

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <BarChart3 className="w-8 h-8 text-adyen-green" />
        <h1 className="text-3xl font-black">Estadísticas</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="glass-card glass-card-hover p-5 flex flex-col">
            <p className="text-lg mb-1">{stat.title}</p>
            <p className="text-[11px] text-gray-500 mb-3">{stat.subtitle}</p>
            <p className={`text-xl font-black ${stat.color}`}>{stat.value}</p>
            {stat.detail && <p className="text-xs text-gray-500 mt-1">{stat.detail}</p>}
          </div>
        ))}
      </div>

      {/* Top results table */}
      {sortedResults.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-bold mb-4">📋 Resultados más populares</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {sortedResults.slice(0, 12).map(([result, count]) => (
              <div key={result} className="bg-black/40 rounded-lg p-3 text-center">
                <p className="text-lg font-black text-white">{result}</p>
                <p className="text-[10px] text-gray-500">{count} veces</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
