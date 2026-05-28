import { getSession } from '../../actions/auth'
import { createServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import AdminClient from './AdminClient'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const session = await getSession()
  if (!session?.is_admin) redirect('/dashboard')

  const supabase = createServerClient()

  const { data: matches } = await supabase
    .from('matches')
    .select('*, home_team:home_team_id(*), away_team:away_team_id(*)')
    .order('match_date', { ascending: true })

  const { data: awardCategories } = await supabase
    .from('award_categories').select('*').order('display_order')

  const { data: awardOptions } = await supabase
    .from('award_options').select('*')

  const { data: awardResults } = await supabase
    .from('award_results').select('*')

  return (
    <AdminClient
      matches={matches || []}
      awardCategories={awardCategories || []}
      awardOptions={awardOptions || []}
      awardResults={awardResults || []}
    />
  )
}
