"use client"

import { useState, useCallback } from 'react'
import { saveAwardPredictionText, randomFillAwards } from '../../actions/predictions'
import { Dices, CheckCircle2 } from 'lucide-react'

interface Props {
  categories: any[]
  options: any[]
  userPredictions: any[]
  results: any[]
}

export default function AwardsClient({ categories, options, userPredictions, results }: Props) {
  const [inputs, setInputs] = useState<Record<number, string>>(() => {
    const s: Record<number, string> = {}
    userPredictions.forEach(p => { 
      const opt = options.find(o => o.id === p.option_id)
      if (opt) s[p.category_id] = opt.name
    })
    return s
  })
  const [savedCats, setSavedCats] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState<Record<number, boolean>>({})

  // Auto-save logic
  let debounceTimer: NodeJS.Timeout
  const handleInputChange = (catId: number, val: string) => {
    setInputs(prev => ({ ...prev, [catId]: val }))
    
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(async () => {
      setSaving(prev => ({ ...prev, [catId]: true }))
      const res = await saveAwardPredictionText(catId, val)
      setSaving(prev => ({ ...prev, [catId]: false }))
      
      if (res.success) {
        setSavedCats(prev => new Set(prev).add(catId))
        setTimeout(() => setSavedCats(prev => { const n = new Set(prev); n.delete(catId); return n }), 2000)
      }
    }, 800)
  }

  const doRandomFill = async () => {
    setLoading(true)
    await randomFillAwards()
    window.location.reload()
  }

  const filledCount = Object.keys(inputs).filter(k => inputs[parseInt(k)]?.trim().length > 0).length
  const totalCount = categories.length

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-300">Premios completados</span>
            <span className="text-sm text-gray-400 font-mono">{filledCount}/{totalCount}</span>
          </div>
          <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-adyen-green to-emerald-400 transition-all duration-500 rounded-full"
              style={{ width: `${totalCount > 0 ? (filledCount / totalCount) * 100 : 0}%` }} />
          </div>
        </div>
        <button onClick={doRandomFill} disabled={loading}
          className="flex items-center gap-2 bg-adyen-surface hover:bg-white/10 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border border-white/5 disabled:opacity-50 shrink-0">
          <Dices className="w-4 h-4 text-adyen-green" />
          {loading ? 'Generando...' : '🎲 Aleatorio'}
        </button>
      </div>

      {/* Award Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map(cat => {
          const catOptions = options.filter(o => o.category_id === cat.id)
          const result = results.find(r => r.category_id === cat.id)
          const resultOpt = result ? catOptions.find(o => o.id === result.option_id) : null
          const selectedInput = inputs[cat.id]?.toLowerCase().trim()
          const isCorrect = resultOpt && selectedInput === resultOpt.name.toLowerCase().trim()
          const isSaved = savedCats.has(cat.id)

          return (
            <div key={cat.id} className={`glass-card p-5 flex flex-col ${isCorrect ? 'border-adyen-green/40' : ''}`}>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{cat.icon}</span>
                <div className="flex-1">
                  <h3 className="font-bold text-base">{cat.name}</h3>
                  <p className="text-[11px] text-gray-500">{cat.description} • {cat.points} pts</p>
                </div>
                {isSaved && <CheckCircle2 className="w-5 h-5 text-adyen-green shrink-0" />}
              </div>

              {resultOpt && (
                <div className="mb-3 p-2.5 bg-adyen-green/10 border border-adyen-green/20 rounded-lg text-xs">
                  <span className="text-gray-400">Ganador real: </span>
                  <span className="font-bold text-adyen-green">{resultOpt.name}</span>
                  {isCorrect && <span className="ml-2 text-adyen-green font-bold">✅ +{cat.points} pts</span>}
                </div>
              )}

              <div className="relative">
                <input
                  type="text"
                  placeholder="Escribe el nombre del jugador o equipo..."
                  value={inputs[cat.id] || ''}
                  onChange={(e) => handleInputChange(cat.id, e.target.value)}
                  className={`w-full bg-black/60 border ${isSaved ? 'border-adyen-green' : 'border-white/10'} rounded-xl px-4 py-3 text-sm focus:border-adyen-green focus:ring-1 focus:ring-adyen-green/50 outline-none transition-all`}
                />
                {saving[cat.id] && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-adyen-green border-t-transparent rounded-full animate-spin" />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
