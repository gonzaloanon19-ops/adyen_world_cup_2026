import { getSession, updateProfile } from '../../actions/auth'
import { User } from 'lucide-react'

export const dynamic = 'force-dynamic'

const AVATARS = ['⚽', '🏆', '🦁', '🐉', '🔥', '⭐', '🎯', '🧙', '🦅', '👑', '💎', '🎪', '🐺', '🦈', '🐝', '🦊']

export default async function ProfilePage() {
  const session = await getSession()
  if (!session) return null

  return (
    <div className="max-w-lg mx-auto space-y-8">
      <div className="flex items-center gap-3">
        <User className="w-8 h-8 text-adyen-green" />
        <h1 className="text-3xl font-black">Tu Perfil</h1>
      </div>

      <div className="glass-card p-6">
        {/* Current avatar display */}
        <div className="flex flex-col items-center mb-6">
          <span className="text-6xl mb-2">{session.avatar}</span>
          <p className="text-lg font-bold">{session.name}</p>
          <p className="text-xs text-gray-500">{session.email}</p>
        </div>

        <form action={updateProfile} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-semibold text-gray-300">Nombre visible</label>
            <input
              type="text"
              id="name"
              name="name"
              defaultValue={session.name}
              className="w-full px-4 py-3 bg-black/60 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-adyen-green/50 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Avatar</label>
            <div className="grid grid-cols-8 gap-2">
              {AVATARS.map(a => (
                <label key={a} className="cursor-pointer">
                  <input type="radio" name="avatar" value={a} defaultChecked={a === session.avatar} className="sr-only peer" />
                  <div className="w-10 h-10 flex items-center justify-center text-xl rounded-lg bg-black/40 border border-white/5 peer-checked:border-adyen-green peer-checked:bg-adyen-green/10 hover:bg-white/5 transition-all">
                    {a}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button type="submit"
            className="w-full primary-gradient py-3 rounded-xl font-bold hover:scale-[1.02] active:scale-95 transition-transform">
            Guardar cambios
          </button>
        </form>
      </div>
    </div>
  )
}
