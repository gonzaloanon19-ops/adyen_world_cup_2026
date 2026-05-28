import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

async function fix() {
  const { data: categories } = await supabase.from('award_categories').select('*').order('id')
  
  if (!categories) {
    console.log('No categories found')
    return
  }

  console.log(`Found ${categories.length} categories.`)
  
  // Find duplicates based on name
  const seen = new Set()
  const toDelete = []
  
  for (const cat of categories) {
    if (seen.has(cat.name)) {
      toDelete.push(cat.id)
    } else {
      seen.add(cat.name)
    }
  }

  if (toDelete.length > 0) {
    console.log(`Deleting ${toDelete.length} duplicate categories...`)
    
    // Also delete their options to avoid orphaned rows
    await supabase.from('award_options').delete().in('category_id', toDelete)
    
    // Delete the categories
    const { error } = await supabase.from('award_categories').delete().in('id', toDelete)
    if (error) console.error('Error deleting categories:', error)
    else console.log('✅ Duplicates removed.')
  } else {
    console.log('No duplicates found.')
  }
}

fix().catch(console.error)
