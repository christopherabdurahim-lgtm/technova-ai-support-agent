/** Small vector coffee pouch used on UI cards (matches the 3D bag's label). */
export function BagArt({ tone = '#2b1810', band = '#efe7da', accent = '#8c4d35', label = 'Dark' }: { tone?: string; band?: string; accent?: string; label?: string }) {
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full drop-shadow-[0_10px_14px_rgba(40,15,5,0.35)]" aria-hidden>
      <defs>
        <linearGradient id={`bag-${label}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <path d="M18 14 h84 l4 14 c4 30 6 70 4 118 q-1 6 -7 6 h-82 q-6 0 -7 -6 c-2 -48 0 -88 4 -118z" fill={tone} />
      <rect x="18" y="10" width="84" height="9" rx="2" fill={tone} />
      <rect x="28" y="50" width="64" height="66" rx="3" fill={band} />
      <text x="60" y="64" textAnchor="middle" fontSize="6" letterSpacing="2" fontWeight="700" fill={tone} fontFamily="Bricolage Grotesque Variable">POURA</text>
      <text x="60" y="90" textAnchor="middle" fontSize="20" fontWeight="900" fill={tone} fontFamily="Fraunces Variable">{label}</text>
      <rect x="44" y="98" width="32" height="1.5" fill={accent} />
      <text x="60" y="108" textAnchor="middle" fontSize="5" letterSpacing="1" fill={tone} fontFamily="Bricolage Grotesque Variable">WHOLE BEAN</text>
      <circle cx="46" cy="32" r="4" fill="#120a06" opacity="0.8" />
      <path d="M18 14 h84 l4 14 c4 30 6 70 4 118 q-1 6 -7 6 h-82 q-6 0 -7 -6 c-2 -48 0 -88 4 -118z" fill={`url(#bag-${label})`} />
    </svg>
  )
}
