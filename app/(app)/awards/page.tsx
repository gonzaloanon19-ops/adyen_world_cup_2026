import { getSession } from '../../actions/auth'
import { createServerClient } from '@/lib/supabase-server'
import AwardsClient from './AwardsClient'

export const dynamic = 'force-dynamic'

export default async function AwardsPage() {
  const session = await getSession()
  if (!session) return null

  const supabase = createServerClient()

  const { data: categories } = await supabase.from('award_categories').select('*').order('display_order')
  const { data: options } = await supabase.from('award_options').select('*')
  const { data: userPredictions } = await supabase
    .from('award_predictions').select('*').eq('user_id', session.id)
  const { data: results } = await supabase.from('award_results').select('*')

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-black mb-1">Premios Especiales</h1>
        <p className="text-gray-500 text-sm">Predice quiénes serán los mejores del torneo.</p>
      </div>

      <AwardsClient
        categories={categories || []}
        options={options || []}
        userPredictions={userPredictions || []}
        results={results || []}
      />
    </div>
  )
}
