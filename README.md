# 🏆 Adyen World Cup — Porra Mundial 2026

> *"Haber corrido antes."*

App web privada para la porra del Mundial 2026 entre compañeros de Adyen. Predicciones, ranking en tiempo real, premios especiales y estadísticas divertidas.

---

## 📸 Pantallas

| Login | Dashboard | Ranking |
|-------|-----------|---------|
| Email simple | 72 partidos con grupos colapsables | Top 3 podium + tabla completa |
| **Awards** | **Stats** | **Admin** |
| Dropdown con jugadores reales | Visionario, Farolillo Rojo, Nostradamus del Lidl | Resultados, premios, bloqueos |

---

## 🏗️ Arquitectura

```
Frontend:  Next.js 16 + React 19 + TypeScript + Tailwind CSS 4
Backend:   Supabase (PostgreSQL) + Next.js Server Actions
Auth:      Cookie-based session (simple para ~10 usuarios)
Styling:   Dark glassmorphism theme, mobile-first
```

### Estructura de archivos
```
app/
├── page.tsx                    # Login
├── actions/
│   ├── auth.ts                 # Login, logout, profile update
│   ├── predictions.ts          # Save, check availability, random fill
│   └── admin.ts                # Results, locks, awards, recalculate
├── (app)/
│   ├── layout.tsx              # App shell (header + mobile nav)
│   ├── dashboard/
│   │   ├── page.tsx            # Match list (server)
│   │   └── MatchList.tsx       # Interactive predictions (client)
│   ├── ranking/page.tsx        # Rankings with podium
│   ├── awards/
│   │   ├── page.tsx            # Awards server
│   │   └── AwardsClient.tsx    # Award dropdowns
│   ├── stats/page.tsx          # Fun statistics
│   ├── profile/page.tsx        # Edit name/avatar
│   └── admin/
│       ├── page.tsx            # Admin server guard
│       └── AdminClient.tsx     # Full admin panel
lib/
├── supabase.ts                 # Client-side Supabase
├── supabase-server.ts          # Server-side Supabase (service role)
├── types.ts                    # TypeScript types
├── utils.ts                    # cn() helper
└── seed-data.ts                # 48 teams, matches, awards data
supabase/
└── schema.sql                  # Complete DB schema + trigger
scripts/
└── seed.ts                     # Seed script
```

---

## 🚀 Setup paso a paso

### 1. Configurar Supabase

1. Ve al [SQL Editor](https://supabase.com/dashboard) de tu proyecto
2. Ejecuta el contenido completo de `supabase/schema.sql`
3. Esto crea todas las tablas, el trigger de "max 2 users por resultado", y las políticas RLS

### 2. Variables de entorno

Crea `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### 3. Instalar y arrancar

```bash
npm install
npm run dev
```

### 4. Seed de datos

Ejecutar el seed para insertar los 48 equipos, 72 partidos de grupos y categorías de premios:

```bash
npx tsx scripts/seed.ts
```

### 5. Crear admin

Después del seed, entra con tu email en la app. Luego en Supabase SQL Editor:

```sql
UPDATE profiles SET is_admin = true WHERE email = 'tu.email@adyen.com';
```

---

## ⚽ Reglas del juego

### Predicciones
- Cada usuario predice el resultado exacto de cada partido
- **Máximo 2 usuarios** pueden elegir el mismo resultado exacto por partido
- Validación en tiempo real (frontend) + trigger en PostgreSQL (backend)

### Puntuación por partido
| Tipo | Puntos |
|------|--------|
| Resultado exacto | 5 × multiplicador |
| Resultado más cercano (si nadie acierta exacto) | 2 × multiplicador |
| Acertar ganador/empate | 1 × multiplicador |
| Incorrecto | 0 |

### Multiplicadores
| Fase | Multiplicador |
|------|--------------|
| Grupos | ×1 |
| Octavos | ×1 |
| Cuartos | ×1 |
| Semifinales | ×2 |
| Final | ×3 |

### Premios especiales
| Premio | Puntos |
|--------|--------|
| Balón de Oro | 5 |
| Bota de Oro | 5 |
| Guante de Oro | 5 |
| Mejor Joven | 5 |
| Fair Play | 5 |
| Gol del Torneo | **25** |

### Desempates (ranking)
1. Más resultados exactos
2. Más resultados cercanos  
3. Más ganadores acertados
4. Orden alfabético

---

## 🎲 Sistema aleatorio

Para usuarios que no saben de fútbol o tienen prisa:
- **Botón por partido**: genera resultado válido respetando disponibilidad
- **"Aleatorio Total"**: rellena todos los partidos pendientes
- **"Aleatorio Premios"**: rellena todos los premios especiales
- Algoritmo semi-realista: favorece 1-0, 2-1, 0-0... evita 8-7

---

## 📊 Estadísticas divertidas

- 🎯 **Visionario**: más resultados exactos
- 🔥 **El Más Arriesgado**: mayor media de goles predichos
- 🏮 **Farolillo Rojo**: menos puntos
- 📊 **Resultado Estrella**: el resultado más elegido
- 👑 **Rey del 1-0**: quien más apuesta por la mínima
- 🧙 **Nostradamus del Lidl**: mejor ratio puntos/partido

---

## 🔧 Panel Admin

- ⚽ Introducir resultados reales y recalcular puntos automáticamente
- 🔒 Bloquear/desbloquear partidos individuales
- 🔒 Bloquear toda la fase de grupos de golpe
- 🏆 Establecer ganadores de premios especiales
- 🔄 Recalcular todos los puntos

---

## 🌐 Despliegue en Vercel

1. Sube a GitHub
2. Importa en [vercel.com](https://vercel.com)
3. Añade las variables de entorno
4. Deploy

---

## 📋 Tareas futuras

- [ ] API de resultados en vivo (API-Football / football-data.org)
- [ ] Supabase Realtime para actualizaciones push
- [ ] PWA (instalar en pantalla de inicio)
- [ ] Notificaciones cuando se acerca un partido
- [ ] Fase eliminatoria dinámica (cruces automáticos)
- [ ] Fun facts avanzados por partido
- [ ] Auditoría de cambios
