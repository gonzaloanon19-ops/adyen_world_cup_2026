"use server"

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'

export async function loginWithEmail(formData: FormData) {
  const email = formData.get('email') as string
  if (!email) redirect('/?error=email_requerido')

  const supabase = createServerClient()

  let { data: profile } = await supabase
    .from('profiles')
    .select('id, name, avatar')
    .eq('email', email)
    .single()

  if (!profile) {
    const name = email.split('@')[0]
    const { data: newProfile, error } = await supabase
      .from('profiles')
      .insert({ email, name })
      .select('id, name, avatar')
      .single()

    if (error || !newProfile) redirect('/?error=error_crear_perfil')
    profile = newProfile
  }

  if (!profile) redirect('/?error=perfil_no_encontrado')

  const c = await cookies()
  c.set('porra_user_id', String(profile.id), {
    httpOnly: true, secure: false, path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 90
  })

  redirect('/dashboard')
}

export async function updateProfile(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/')

  const name = formData.get('name') as string
  const avatar = formData.get('avatar') as string

  const supabase = createServerClient()
  await supabase.from('profiles').update({
    name: name || session.name,
    avatar: avatar || session.avatar,
  }).eq('id', session.id)

  redirect('/dashboard')
}

export async function logout() {
  const c = await cookies()
  c.delete('porra_user_id')
  redirect('/')
}

export async function getSession() {
  const c = await cookies()
  const userId = c.get('porra_user_id')?.value
  if (!userId) return null

  const supabase = createServerClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', parseInt(userId))
    .single()

  return profile
}
