"use client"

import { useState } from 'react'
import { setMatchResult, lockMatch, unlockMatch, lockAllGroupMatches, setAwardResultText, recalculateAllPoints } from '../../actions/admin'
import { Settings, Lock, Unlock, RefreshCw, Trophy, ChevronDown, ChevronUp } from 'lucide-react'
import { getFlagUrl } from '@/lib/utils'

interface Props {
  matches: any[]
  awardCategories: any[]
  awardOptions: any[]
  awardResults: any[]
}

export default function AdminClient({ matches, awardCategories, awardOptions, awardResults }: Props) {
  const [tab, setTab] = useState<'matches' | 'awards' | 'tools'>('matches')
  const [msg, setMsg] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const showMsg = (text: string) => { setMsg(text); setTimeout(() => setMsg(''), 3000) }

  const handleSaveResult = async (matchId: number) => {
    const h = (document.getElementById(`h_${matchId}`) as HTMLInputElement)?.value
    const a = (document.getElementById(`a_${matchId}`) as HTMLInputElement)?.value
    if (h === '' || a === '') return
    const res = await setMatchResult(matchId, parseInt(h), parseInt(a))
    showMsg(res.success ? '✅ Resultado guardado y puntos recalculados' : `❌ ${res.error}`)
  }

  const handleLock = async (matchId: number) => {
    await lockMatch(matchId)
    showMsg('🔒 Partido bloqueado')
    window.location.reload()
  }

  const handleUnlock = async (matchId: number) => {
    await unlockMatch(matchId)
    showMsg('🔓 Partido desbloqueado')
    window.location.reload()
  }

  const handleLockAll = async () => {
    await lockAllGroupMatches()
    showMsg('🔒 Todos los partidos de grupos bloqueados')
    window.location.reload()
  }

  const handleRecalculate = async () => {
    const res = await recalculateAllPoints()
    showMsg(res.success ? '✅ Puntos recalculados' : `❌ ${res.error}`)
  }

  const handleSetAwardResult = async (catId: number) => {
    const el = document.getElementById(`award_${catId}`) as HTMLInputElement
    const val = el.value.trim()
    if (!val) return
    const res = await setAwardResultText(catId, val)
    if (res.success) alert('Premio guardado')
    else alert('Error: ' + res.error)
  }

  // Group matches
  const grouped: Record<string, any[]> = {}
  matches.forEach(m => {
    const k = m.group_name || m.phase
    if (!grouped[k]) grouped[k] = []
    grouped[k].push(m)
  })
  const groups = Object.keys(grouped).sort()

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8 text-adyen-green" />
        <h1 className="text-3xl font-black">Panel Admin</h1>
      </div>

      {msg && (
        <div className="p-3 bg-adyen-green/10 border border-adyen-green/20 text-adyen-green rounded-xl text-sm font-semibold text-center">
          {msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {(['matches', 'awards', 'tools'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              tab === t ? 'bg-adyen-green text-black' : 'bg-adyen-surface text-gray-400 hover:text-white'
            }`}>
            {t === 'matches' ? '⚽ Resultados' : t === 'awards' ? '🏆 Premios' : '🔧 Herramientas'}
          </button>
        ))}
      </div>

      {/* Matches Tab */}
      {tab === 'matches' && (
        <div className="space-y-4">
          {groups.map(group => (
            <div key={group}>
              <button onClick={() => setCollapsed(p => ({ ...p, [group]: !p[group] }))}
                className="w-full flex items-center justify-between bg-adyen-card/60 px-4 py-2.5 rounded-lg border border-white/5 mb-2">
                <span className="text-xs font-black uppercase tracking-widest text-adyen-green">Grupo {group}</span>
                {collapsed[group] ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronUp className="w-4 h-4 text-gray-500" />}
              </button>

              {!collapsed[group] && grouped[group].map(m => (
                <div key={m.id} className="flex flex-wrap items-center gap-2 bg-black/30 p-3 rounded-xl mb-2">
                  <div className="flex items-center justify-end min-w-[60px]">
                    {m.home_team ? (
                      <img src={getFlagUrl(m.home_team.code)} alt={m.home_team.name} title={m.home_team.name} className="w-8 h-6 object-cover rounded-sm shadow-sm border border-white/10" />
                    ) : (
                      <span title="Por definir">🏳️</span>
                    )}
                  </div>
                  <input type="number" id={`h_${m.id}`} defaultValue={m.home_score ?? ''}
                    className="w-12 h-10 text-center bg-adyen-surface border border-white/10 rounded-lg text-sm font-bold" />
                  <span className="text-gray-600 text-xs font-bold">-</span>
                  <input type="number" id={`a_${m.id}`} defaultValue={m.away_score ?? ''}
                    className="w-12 h-10 text-center bg-adyen-surface border border-white/10 rounded-lg text-sm font-bold" />
                  <div className="flex items-center min-w-[60px]">
                    {m.away_team ? (
                      <img src={getFlagUrl(m.away_team.code)} alt={m.away_team.name} title={m.away_team.name} className="w-8 h-6 object-cover rounded-sm shadow-sm border border-white/10" />
                    ) : (
                      <span title="Por definir">🏳️</span>
                    )}
                  </div>
                  <div className="flex gap-1 ml-auto">
                    <button onClick={() => handleSaveResult(m.id)}
                      className="px-3 py-1.5 bg-adyen-green text-black text-xs font-bold rounded-lg hover:bg-adyen-green/80">
                      Guardar
                    </button>
                    {m.locked ? (
                      <button onClick={() => handleUnlock(m.id)} className="p-1.5 text-yellow-500 hover:bg-yellow-500/10 rounded-lg" title="Desbloquear">
                        <Unlock className="w-4 h-4" />
                      </button>
                    ) : (
                      <button onClick={() => handleLock(m.id)} className="p-1.5 text-gray-500 hover:bg-white/5 rounded-lg" title="Bloquear">
                        <Lock className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {m.status === 'finished' && (
                    <span className="text-[10px] text-adyen-green font-bold bg-adyen-green/10 px-2 py-0.5 rounded">FINALIZADO</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Awards Tab */}
      {tab === 'awards' && (
        <div className="space-y-4">
          {awardCategories.map(cat => {
            const currentResult = awardResults.find(r => r.category_id === cat.id)
            const currentResultOption = currentResult ? awardOptions.find(o => o.id === currentResult.option_id) : null
            return (
              <div key={cat.id} className="glass-card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{cat.icon}</span>
                  <h3 className="font-bold">{cat.name}</h3>
                  <span className="text-xs text-gray-500 ml-auto">{cat.points} pts</span>
                </div>
                <div className="flex gap-2">
                  <input type="text" id={`award_${cat.id}`} defaultValue={currentResultOption?.name || ''}
                    placeholder="Escribe el ganador real..."
                    className="flex-1 bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-sm" />
                  <button onClick={() => handleSetAwardResult(cat.id)}
                    className="px-4 py-2 bg-adyen-green text-black text-sm font-bold rounded-lg">
                    Confirmar
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tools Tab */}
      {tab === 'tools' && (
        <div className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-bold mb-3">🔒 Bloquear Fase de Grupos</h3>
            <p className="text-xs text-gray-500 mb-3">Bloquea todos los partidos de la fase de grupos de golpe.</p>
            <button onClick={handleLockAll}
              className="px-4 py-2 bg-yellow-500 text-black text-sm font-bold rounded-lg">
              Bloquear todos los partidos de grupos
            </button>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-bold mb-3">🔄 Recalcular Puntos</h3>
            <p className="text-xs text-gray-500 mb-3">Recalcula los puntos de todos los partidos finalizados.</p>
            <button onClick={handleRecalculate}
              className="flex items-center gap-2 px-4 py-2 bg-adyen-green text-black text-sm font-bold rounded-lg">
              <RefreshCw className="w-4 h-4" /> Recalcular todo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
