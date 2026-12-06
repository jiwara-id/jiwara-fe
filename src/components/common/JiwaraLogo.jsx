
/**
 * Logo Jiwara: teratai sage dengan inti terakota.
 * variant:
 * - 'badge': lingkaran/ikon sage #4F7259 dengan teratai krem #FAF6EF & inti #C4704F
 * - 'inverse': lingkaran krem #FAF6EF dengan teratai sage #4F7259 & inti #C4704F
 * - 'lotus': teratai sage langsung di atas latar terang (mis. onboarding)
 */
export default function JiwaraLogo({ size = 38, variant = 'badge', className = '' }) {
  if (variant === 'lotus') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M256 92 C280 138 298 182 298 220 C298 258 278 284 256 302 C234 284 214 258 214 220 C214 182 232 138 256 92 Z"
          fill="#4F7259"
        />
        <path
          d="M232 310 C160 294 116 228 104 144 C164 172 206 232 232 310 Z"
          fill="#6E8B74"
        />
        <path
          d="M280 310 C352 294 396 228 408 144 C348 172 306 232 280 310 Z"
          fill="#6E8B74"
        />
        <path
          d="M144 346 C218.67 391.33 293.33 391.33 368 346"
          stroke="#C9DCCF"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <circle cx="256" cy="270" r="26" fill="#C4704F" />
      </svg>
    );
  }

  const isInverse = variant === 'inverse';
  const bg = isInverse ? '#FAF6EF' : '#4F7259';
  const petal = isInverse ? '#4F7259' : '#FAF6EF';
  const arc = isInverse ? '#6E8B74' : '#C9DCCF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="256" cy="256" r="256" fill={bg} />
      <path
        d="M256 96 C280 142 298 184 298 222 C298 260 278 286 256 304 C234 286 214 260 214 222 C214 184 232 142 256 96 Z"
        fill={petal}
      />
      <path
        d="M232 312 C160 296 116 232 104 148 C164 176 206 236 232 312 Z"
        fill={petal}
      />
      <path
        d="M280 312 C352 296 396 232 408 148 C348 176 306 236 280 312 Z"
        fill={petal}
      />
      <path
        d="M148 350 C220 392 292 392 364 350"
        stroke={arc}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <circle cx="256" cy="272" r="25" fill="#C4704F" />
    </svg>
  );
}
