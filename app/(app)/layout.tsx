import { getSession } from '../actions/auth'
import { logout } from '../actions/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Trophy, LayoutGrid, Award, BarChart3, Settings, User, LogOut } from 'lucide-react'
import RealtimeSubscriber from '@/components/RealtimeSubscriber'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/')

  const navItems = [
    { href: '/dashboard', label: 'Partidos', icon: LayoutGrid },
    { href: '/ranking', label: 'Ranking', icon: Trophy },
    { href: '/awards', label: 'Premios', icon: Award },
    { href: '/stats', label: 'Stats', icon: BarChart3 },
    { href: '/profile', label: 'Perfil', icon: User },
  ]

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0">
      {/* Desktop Header */}
      <header className="sticky top-0 z-50 bg-adyen-card/90 backdrop-blur-xl border-b border-white/5 hidden md:block">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-6 h-6 rounded-full overflow-hidden flex items-center justify-center bg-black group-hover:scale-110 transition-transform">
              <Image src="/adyen.png" alt="Adyen" width={24} height={24} className="object-cover" />
            </div>
            <span className="font-black text-lg tracking-tight">Adyen World Cup</span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map(item => (
              <Link key={item.href} href={item.href}
                className="px-3.5 py-2 text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all">
                {item.label}
              </Link>
            ))}
            {session.is_admin && (
              <Link href="/admin"
                className="px-3.5 py-2 text-sm font-medium text-adyen-green hover:bg-adyen-green/10 rounded-lg transition-all">
                Admin
              </Link>
            )}
            <div className="flex items-center gap-2 ml-4 pl-4 border-l border-white/10">
              <span className="text-xl">{session.avatar}</span>
              <span className="text-sm font-semibold">{session.name}</span>
              <form action={logout}>
                <button className="ml-3 p-1.5 text-gray-500 hover:text-red-400 transition-colors" title="Salir">
                  <LogOut className="w-4 h-4" />
                </button>
              </form>
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6">
        <RealtimeSubscriber />
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-adyen-card/95 backdrop-blur-xl border-t border-white/5 z-50 px-2 py-2 flex justify-around items-center">
        {navItems.map(item => (
          <Link key={item.href} href={item.href}
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-adyen-green transition-colors px-2 py-1">
            <item.icon className="w-5 h-5" />
            <span className="text-[10px] font-semibold">{item.label}</span>
          </Link>
        ))}
        {session.is_admin && (
          <Link href="/admin"
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-adyen-green transition-colors px-2 py-1">
            <Settings className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Admin</span>
          </Link>
        )}
      </nav>
    </div>
  )
}
