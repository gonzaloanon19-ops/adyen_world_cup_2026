"use client"

import { useState, useEffect, useCallback } from 'react'
import { Dices, CheckCircle2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { savePrediction, checkAvailability, randomFillPredictions, randomFillSinglePrediction, removeAllPredictions } from '../../actions/predictions'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { getFlagUrl } from '@/lib/utils'

interface Props {
  groupedMatches: Record<string, any[]>
  initialPredictions: any[]
  userId: number
  totalMatches: number
}

export default function MatchList({ groupedMatches, initialPredictions, userId, totalMatches }: Props) {
  const [predictions, setPredictions] = useState<Record<number, { h: number | '', a: number | '' }>>({})
  const [statusMsg, setStatusMsg] = useState<Record<number, { text: string; type: 'ok' | 'warn' | 'error' }>>({})
  const [loading, setLoading] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState<Record<number, boolean>>({})

  useEffect(() => {
    const p: Record<number, { h: number; a: number }> = {}
    initialPredictions.forEach(pred => {
      p[pred.match_id] = { h: pred.home_score, a: pred.away_score }
    })
    setPredictions(p)
  }, [initialPredictions])

  const filledCount = Object.keys(predictions).filter(
    k => predictions[parseInt(k)]?.h !== '' && predictions[parseInt(k)]?.a !== ''
  ).length

  const handleScoreChange = useCallback(async (matchId: number, team: 'h' | 'a', val: string) => {
    const numVal = val === '' ? '' : parseInt(val)
    if (val !== '' && isNaN(numVal as number)) return
    if (typeof numVal === 'number' && numVal < 0) return

    const current = predictions[matchId] || { h: '', a: '' }
    const newPred = { ...current, [team]: numVal }
    setPredictions(prev => ({ ...prev, [matchId]: newPred }))

    if (newPred.h !== '' && newPred.h !== undefined && newPred.a !== '' && newPred.a !== undefined) {
      setSaving(prev => ({ ...prev, [matchId]: true }))
      const avail = await checkAvailability(matchId, newPred.h as number, newPred.a as number)

      if (!avail.available) {
        setStatusMsg(prev => ({ ...prev, [matchId]: { text: 'Resultado agotado. Haber corrido antes.', type: 'error' } }))
        setSaving(prev => ({ ...prev, [matchId]: false }))
        return
      }

      setStatusMsg(prev => ({
        ...prev,
        [matchId]: {
          text: `Disponible: queda${avail.remaining === 1 ? '' : 'n'} ${avail.remaining} plaza${avail.remaining === 1 ? '' : 's'}`,
          type: 'warn',
        },
      }))

      const res = await savePrediction(matchId, newPred.h as number, newPred.a as number)
      setSaving(prev => ({ ...prev, [matchId]: false }))

      if (res.error) {
        setStatusMsg(prev => ({ ...prev, [matchId]: { text: res.error!, type: 'error' } }))
      } else {
        setStatusMsg(prev => ({ ...prev, [matchId]: { text: '✓ Guardado', type: 'ok' } }))
        // Clear after 3 seconds
        setTimeout(() => setStatusMsg(prev => {
          const copy = { ...prev }
          if (copy[matchId]?.type === 'ok') delete copy[matchId]
          return copy
        }), 3000)
      }
    }
  }, [predictions])

  const doRandomFill = async () => {
    if (!confirm('Esto llenará aleatoriamente todos los partidos sin resultado. ¿Continuar?')) return
    setLoading(true)
    await randomFillPredictions()
    window.location.reload()
  }

  const doRemoveAll = async () => {
    if (!confirm('¿Estás seguro de que quieres borrar todos tus resultados no bloqueados?')) return
    setLoading(true)
    await removeAllPredictions()
    window.location.reload()
  }

  const doRandomSingleMatch = async (matchId: number) => {
    setSaving(prev => ({ ...prev, [matchId]: true }))
    const res = await randomFillSinglePrediction(matchId)
    if (res.success && res.home !== undefined && res.away !== undefined) {
      setPredictions(prev => ({ ...prev, [matchId]: { h: res.home as number, a: res.away as number } }))
      setStatusMsg(prev => ({ ...prev, [matchId]: { text: 'Resultado generado automáticamente 🎲', type: 'ok' } }))
      setTimeout(() => setStatusMsg(prev => {
        const copy = { ...prev }
        if (copy[matchId]?.type === 'ok') delete copy[matchId]
        return copy
      }), 3000)
    } else {
      setStatusMsg(prev => ({ ...prev, [matchId]: { text: res.error || 'No se pudo generar', type: 'error' } }))
    }
    setSaving(prev => ({ ...prev, [matchId]: false }))
  }

  const toggleGroup = (g: string) => {
    setCollapsed(prev => ({ ...prev, [g]: !prev[g] }))
  }

  const ORDER = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', '16avos', 'Octavos', 'Cuartos', 'Semis', '3º Puesto', 'Final']
  const groups = Object.keys(groupedMatches).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))

  return (
    <div className="space-y-6">
      {/* Progress + Random Fill */}
      <div className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold text-lg">Fase de Grupos</h2>
            <span className="text-sm text-gray-400 font-mono">{filledCount}/{totalMatches}</span>
          </div>
          <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-adyen-green to-emerald-400 transition-all duration-500 rounded-full"
              style={{ width: `${totalMatches > 0 ? (filledCount / totalMatches) * 100 : 0}%` }}
            />
          </div>
          {filledCount === totalMatches && totalMatches > 0 && (
            <p className="text-adyen-green text-xs mt-2 font-semibold">🎉 ¡Porra completada!</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5 shrink-0">
          <button onClick={doRandomFill} disabled={loading}
            className="flex items-center justify-center gap-2 bg-adyen-surface hover:bg-white/10 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border border-white/5 disabled:opacity-50">
            <Dices className="w-4 h-4 text-adyen-green" />
            {loading ? 'Generando...' : '🎲 Aleatorio Total'}
          </button>
          <button onClick={doRemoveAll} disabled={loading}
            className="text-[10px] text-gray-500 hover:text-red-400 font-bold uppercase tracking-wider transition-colors text-center w-full py-1">
            Borrar resultados
          </button>
        </div>
      </div>

      {loading && (
        <div className="p-4 bg-adyen-green/10 border border-adyen-green/20 text-adyen-green rounded-xl flex items-center justify-center animate-pulse font-semibold text-sm">
          Generando resultados automáticamente... 🎲
        </div>
      )}

      {/* Groups */}
      {groups.map(group => {
        const matches = groupedMatches[group]
        const isCollapsed = collapsed[group]

        return (
          <div key={group} className="space-y-3">
            <button
              onClick={() => toggleGroup(group)}
              className="w-full flex items-center justify-between bg-adyen-card/60 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-black uppercase tracking-widest text-adyen-green bg-adyen-green/10 px-2.5 py-1 rounded-md">
                  {ORDER.indexOf(group) > 11 ? group : `Grupo ${group}`}
                </span>
                <span className="text-xs text-gray-500">{matches.length} partidos</span>
              </div>
              {isCollapsed ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronUp className="w-4 h-4 text-gray-500" />}
            </button>

            {!isCollapsed && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {matches.map((match: any) => {
                  const pred = predictions[match.id] || { h: '', a: '' }
                  const status = statusMsg[match.id]
                  const isSaving = saving[match.id]
                  const isFinished = match.status === 'finished'
                  const dateStr = format(new Date(match.match_date), "d MMM", { locale: es })

                  return (
                    <div key={match.id} className={`glass-card glass-card-hover p-5 flex flex-col relative transition-all ${isFinished ? 'opacity-70' : ''}`}>
                      {/* Header */}
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{dateStr}</span>
                        {isFinished && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-adyen-green bg-adyen-green/10 px-2 py-0.5 rounded">
                            Final: {match.home_score}-{match.away_score}
                          </span>
                        )}
                        {match.locked && !isFinished && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded">
                            🔒 Bloqueado
                          </span>
                        )}
                      </div>

                      {match.status === 'live' && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-red-500/20 text-red-500 px-2 py-0.5 rounded text-[10px] font-black tracking-widest animate-pulse z-10">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                          LIVE: {match.home_score} - {match.away_score}
                        </div>
                      )}

                      {/* Teams + Score Inputs */}
                      <div className="flex items-center justify-between mb-4">
                        {/* Home */}
                        <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                          {match.home_team ? (
                            <img src={getFlagUrl(match.home_team.code)} alt={match.home_team.name} title={match.home_team.name} className="w-14 h-10 object-cover rounded-md shadow-md border border-white/10" />
                          ) : (
                            <div className="w-14 h-10 flex items-center justify-center bg-white/5 rounded-md border border-white/10" title="Por definir">
                              <span className="text-2xl leading-none opacity-50">🏳️</span>
                            </div>
                          )}
                          <span className="font-bold text-[10px] text-gray-300 tracking-wide text-center truncate w-full px-1">{match.home_team?.name || 'Por definir'}</span>
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={pred.h}
                            onChange={e => handleScoreChange(match.id, 'h', e.target.value)}
                            disabled={match.locked}
                            className="w-14 h-14 text-center text-2xl font-black bg-black/60 border border-white/10 rounded-xl focus:border-adyen-green focus:ring-1 focus:ring-adyen-green/50 outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-1"
                          />
                        </div>

                        {/* VS */}
                        <div className="flex flex-col items-center px-3 gap-1">
                          <span className="text-gray-600 font-black text-xs tracking-widest">VS</span>
                          {isSaving && (
                            <div className="w-3 h-3 border-2 border-adyen-green border-t-transparent rounded-full animate-spin" />
                          )}
                        </div>

                        {/* Away */}
                        <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                          {match.away_team ? (
                            <img src={getFlagUrl(match.away_team.code)} alt={match.away_team.name} title={match.away_team.name} className="w-14 h-10 object-cover rounded-md shadow-md border border-white/10" />
                          ) : (
                            <div className="w-14 h-10 flex items-center justify-center bg-white/5 rounded-md border border-white/10" title="Por definir">
                              <span className="text-2xl leading-none opacity-50">🏳️</span>
                            </div>
                          )}
                          <span className="font-bold text-[10px] text-gray-300 tracking-wide text-center truncate w-full px-1">{match.away_team?.name || 'Por definir'}</span>
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={pred.a}
                            onChange={e => handleScoreChange(match.id, 'a', e.target.value)}
                            disabled={match.locked}
                            className="w-14 h-14 text-center text-2xl font-black bg-black/60 border border-white/10 rounded-xl focus:border-adyen-green focus:ring-1 focus:ring-adyen-green/50 outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-1"
                          />
                        </div>
                      </div>

                      {/* Random Single Match Button & Fun Facts */}
                      {!match.locked && !isFinished && (
                        <div className="flex justify-center mb-3">
                          <button
                            onClick={() => doRandomSingleMatch(match.id)}
                            disabled={isSaving}
                            className="text-xs flex items-center gap-1 text-adyen-green hover:bg-adyen-green/10 px-2.5 py-1 rounded-md transition-colors"
                          >
                            <Dices className="w-3.5 h-3.5" />
                            <span>Aleatorio</span>
                          </button>
                        </div>
                      )}

                      {/* Fun Facts */}
                      <div className="mb-3 px-1 text-center">
                        {match.fun_fact_duel && (
                          <p className="text-[10px] text-gray-400 italic mb-1 leading-tight text-balance">
                            {match.fun_fact_duel}
                          </p>
                        )}
                        {(match.home_team?.fun_fact || match.away_team?.fun_fact) && (
                          <div className="flex flex-col gap-0.5 mt-1">
                            {match.home_team?.fun_fact && (
                              <p className="text-[9px] text-gray-500 leading-tight">
                                <span className="font-semibold text-gray-400">{match.home_team.name}:</span> {match.home_team.fun_fact}
                              </p>
                            )}
                            {match.away_team?.fun_fact && (
                              <p className="text-[9px] text-gray-500 leading-tight">
                                <span className="font-semibold text-gray-400">{match.away_team.name}:</span> {match.away_team.fun_fact}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Status */}
                      <div className="h-6 flex items-center justify-center">
                        {status && (
                          <div className={`text-[11px] font-semibold flex items-center gap-1 ${
                            status.type === 'error' ? 'text-red-400' :
                            status.type === 'ok' ? 'text-adyen-green' : 'text-yellow-400'
                          }`}>
                            {status.type === 'error' ? <AlertCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                            {status.text}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
