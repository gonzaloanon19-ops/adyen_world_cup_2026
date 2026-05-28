import { loginWithEmail } from './actions/auth'
import { ArrowRight } from 'lucide-react'
import Image from 'next/image'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const error = params.error

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-30%] left-[-15%] w-[60%] h-[60%] rounded-full bg-adyen-green/15 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-30%] right-[-15%] w-[50%] h-[50%] rounded-full bg-emerald-600/10 blur-[150px] pointer-events-none" />

      <div className="z-10 w-full max-w-md flex flex-col items-center">
        {/* Logo */}
        <div className="mb-8 p-1 rounded-full border border-white/5 glow-green animate-float bg-black overflow-hidden flex items-center justify-center">
          <Image src="/adyen.png" alt="Adyen" width={80} height={80} className="rounded-full object-cover" />
        </div>

        <h1 className="text-5xl md:text-6xl font-black tracking-tight mb-3 text-center text-gradient">
          Adyen World Cup
        </h1>
        <p className="text-lg text-gray-400 mb-2 text-center font-medium italic">
          &ldquo;Haber corrido antes.&rdquo;
        </p>
        <p className="text-sm text-gray-600 mb-10 text-center">
          Mundial 2026 • Porra privada entre compañeros
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/40 text-red-400 rounded-xl text-sm font-semibold w-full text-center">
            ⚠️ {decodeURIComponent(error as string)}
          </div>
        )}

        <div className="glass-card w-full p-8 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-adyen-green/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

          <form action={loginWithEmail} className="relative z-10 flex flex-col space-y-6">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-semibold text-gray-300">
                Email de Adyen
              </label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="tu.nombre@adyen.com"
                required
                autoComplete="email"
                className="w-full px-4 py-3.5 bg-black/60 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-adyen-green/60 focus:border-transparent transition-all text-white placeholder-gray-500 text-base"
              />
            </div>

            <button
              type="submit"
              className="w-full primary-gradient py-3.5 px-4 rounded-xl font-bold text-base flex items-center justify-center group/btn hover:scale-[1.02] active:scale-95 transition-transform shadow-lg"
            >
              Entrar a la Porra
              <ArrowRight className="ml-2 w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>

        <p className="mt-8 text-xs text-gray-600 text-center max-w-xs leading-relaxed">
          App privada para la oficina. Solo 2 personas pueden elegir el mismo resultado exacto por partido. 🎯
        </p>
      </div>
    </main>
  )
}
