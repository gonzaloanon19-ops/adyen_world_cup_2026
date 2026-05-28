import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getFlagUrl(code: string | undefined): string {
  if (!code) return ''
  
  const map: Record<string, string> = {
    'MEX': 'mx', 'RSA': 'za', 'KOR': 'kr', 'CZE': 'cz',
    'CAN': 'ca', 'BIH': 'ba', 'QAT': 'qa', 'SUI': 'ch',
    'BRA': 'br', 'MAR': 'ma', 'HAI': 'ht', 'SCO': 'gb-sct',
    'USA': 'us', 'PAR': 'py', 'AUS': 'au', 'TUR': 'tr',
    'GER': 'de', 'CUW': 'cw', 'CIV': 'ci', 'ECU': 'ec',
    'NED': 'nl', 'JPN': 'jp', 'SWE': 'se', 'TUN': 'tn',
    'BEL': 'be', 'EGY': 'eg', 'IRN': 'ir', 'NZL': 'nz',
    'ESP': 'es', 'CPV': 'cv', 'KSA': 'sa', 'URU': 'uy',
    'FRA': 'fr', 'SEN': 'sn', 'IRQ': 'iq', 'NOR': 'no',
    'ARG': 'ar', 'ALG': 'dz', 'AUT': 'at', 'JOR': 'jo',
    'POR': 'pt', 'COD': 'cd', 'UZB': 'uz', 'COL': 'co',
    'ENG': 'gb-eng', 'CRO': 'hr', 'GHA': 'gh', 'PAN': 'pa'
  }
  
  const iso = map[code.toUpperCase()]
  if (!iso) return ''
  
  return `https://flagcdn.com/${iso}.svg`
}
