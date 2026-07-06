interface Props {
  height?: number;
  light?: boolean;
  variant?: 'horizontal' | 'badge'; // badge = circular hero logo, horizontal = navbar
  className?: string;
}

export default function Logo({ height = 36, light = false, variant = 'horizontal', className = '' }: Props) {
  return variant === 'badge'
    ? <BadgeLogo height={height} light={light} className={className} />
    : <HorizontalLogo height={height} light={light} className={className} />;
}

// ── Badge (hero): circular globe with orbiting "AllForAll" text ────────────────

function BadgeLogo({ height, light, className }: { height: number; light: boolean; className: string }) {
  const tc  = light ? 'rgba(255,255,255,0.9)' : '#0D9488';
  const oc  = light ? 'rgba(255,255,255,0.65)' : '#F97316';
  const txt = light ? 'rgba(255,255,255,0.85)' : '#0F766E';
  // Orbit text repeated enough to always fill the ring
  const orbitText = 'AllForAll  ·  AllForAll  ·  AllForAll  ·  AllForAll  ·  AllForAll  ·  AllForAll  ·  ';

  return (
    <svg viewBox="0 0 160 160" height={height} xmlns="http://www.w3.org/2000/svg"
      role="img" aria-label="AllForAll" className={className}>
      <defs>
        {/* Path for orbiting text — two-arc circle, r=66, centre (80,80) */}
        <path id="afa-orbit" d="M 80 14 A 66 66 0 1 1 80 146 A 66 66 0 1 1 80 14" fill="none" />

        {/* Radial glow behind globe */}
        <radialGradient id="afa-glow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor={tc} stopOpacity="0.18" />
          <stop offset="100%" stopColor={tc} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer decorative ring */}
      <circle cx="80" cy="80" r="73" fill="none" stroke={tc} strokeWidth="0.75" opacity="0.3" />

      {/* ── Orbiting "AllForAll" text ── */}
      <text fontSize="10.5" letterSpacing="2.5"
        fontFamily="system-ui,-apple-system,'Segoe UI',sans-serif"
        fontWeight="700" fill={txt} opacity="0.9">
        <textPath href="#afa-orbit">
          <animate attributeName="startOffset"
            from="0%" to="100%" dur="14s" repeatCount="indefinite" calcMode="linear" />
          {orbitText}
        </textPath>
      </text>

      {/* ── Globe body ── */}
      <circle cx="80" cy="80" r="50" fill="url(#afa-glow)" />
      <circle cx="80" cy="80" r="50" fill="none" stroke={tc} strokeWidth="1.5" opacity="0.3" />

      {/* Equator (static) */}
      <ellipse cx="80" cy="80" rx="47" ry="13" fill="none" stroke={tc} strokeWidth="1" opacity="0.35" />

      {/* Meridian 1 — teal, starts face-on */}
      <ellipse cx="80" cy="80" rx="47" ry="47" fill="none" stroke={tc} strokeWidth="1.5">
        <animate attributeName="rx" values="47;0;47;0;47" dur="4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0.15;0.9;0.15;0.9" dur="4s" repeatCount="indefinite" />
      </ellipse>

      {/* Meridian 2 — orange, starts edge-on */}
      <ellipse cx="80" cy="80" rx="0" ry="47" fill="none" stroke={oc} strokeWidth="1.5">
        <animate attributeName="rx" values="0;47;0;47;0" dur="4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.15;0.9;0.15;0.9;0.15" dur="4s" repeatCount="indefinite" />
      </ellipse>

      {/* People dots — pulsing in counterphase with meridians */}
      <circle cx="80" cy="30" r="5" fill={tc}>
        <animate attributeName="opacity" values="1;0.3;1" dur="4s" repeatCount="indefinite" />
        <animate attributeName="r" values="5;3.5;5" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="130" cy="80" r="5" fill={oc}>
        <animate attributeName="opacity" values="0.3;1;0.3" dur="4s" repeatCount="indefinite" />
        <animate attributeName="r" values="3.5;5;3.5" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="80" cy="130" r="5" fill={tc}>
        <animate attributeName="opacity" values="1;0.3;1" dur="4s" repeatCount="indefinite" />
        <animate attributeName="r" values="5;3.5;5" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="30" cy="80" r="5" fill={oc}>
        <animate attributeName="opacity" values="0.3;1;0.3" dur="4s" repeatCount="indefinite" />
        <animate attributeName="r" values="3.5;5;3.5" dur="4s" repeatCount="indefinite" />
      </circle>

      {/* Glassy highlight */}
      <ellipse cx="62" cy="57" rx="16" ry="10" fill="white" opacity={light ? 0.1 : 0.15}
        transform="rotate(-30 62 57)" />

      {/* Core */}
      <circle cx="80" cy="80" r="8"  fill={tc} opacity="0.12" />
      <circle cx="80" cy="80" r="3"  fill={tc} opacity="0.7" />
    </svg>
  );
}

// ── Horizontal (navbar): animated globe mark + "AllForAll" gradient wordmark ──

function HorizontalLogo({ height, light, className }: { height: number; light: boolean; className: string }) {
  const tc = light ? 'rgba(255,255,255,0.9)' : '#0D9488';
  const oc = light ? 'rgba(255,255,255,0.65)' : '#F97316';
  // Unique IDs to avoid collisions when rendered in multiple places
  const gradId = `afa-wg-${light ? 'l' : 'd'}`;

  return (
    <svg viewBox="0 0 195 44" height={height} xmlns="http://www.w3.org/2000/svg"
      role="img" aria-label="AllForAll" className={className}>
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%">
            <animate attributeName="stop-color"
              values={light
                ? 'rgba(255,255,255,0.95);rgba(255,255,255,0.6);rgba(255,255,255,0.95)'
                : '#F97316;#0D9488;#F97316'}
              dur="4s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%">
            <animate attributeName="stop-color"
              values={light
                ? 'rgba(255,255,255,0.6);rgba(255,255,255,0.95);rgba(255,255,255,0.6)'
                : '#0D9488;#F97316;#0D9488'}
              dur="4s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
      </defs>

      {/* ── Globe mark (centre 22,22) ── */}

      {/* Outer rim */}
      <circle cx="22" cy="22" r="19" fill="none" stroke={tc} strokeWidth="1.2" opacity="0.25" />

      {/* Equator */}
      <ellipse cx="22" cy="22" rx="17" ry="5" fill="none" stroke={tc} strokeWidth="0.9" opacity="0.35" />

      {/* Meridian 1 — teal */}
      <ellipse cx="22" cy="22" rx="17" ry="17" fill="none" stroke={tc} strokeWidth="1.4">
        <animate attributeName="rx" values="17;0;17;0;17" dur="4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0.15;0.9;0.15;0.9" dur="4s" repeatCount="indefinite" />
      </ellipse>

      {/* Meridian 2 — orange */}
      <ellipse cx="22" cy="22" rx="0" ry="17" fill="none" stroke={oc} strokeWidth="1.4">
        <animate attributeName="rx" values="0;17;0;17;0" dur="4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.15;0.9;0.15;0.9;0.15" dur="4s" repeatCount="indefinite" />
      </ellipse>

      {/* People dots */}
      <circle cx="22" cy="3"  r="2.5" fill={tc}>
        <animate attributeName="opacity" values="1;0.3;1" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="41" cy="22" r="2.5" fill={oc}>
        <animate attributeName="opacity" values="0.3;1;0.3" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="22" cy="41" r="2.5" fill={tc}>
        <animate attributeName="opacity" values="1;0.3;1" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="3"  cy="22" r="2.5" fill={oc}>
        <animate attributeName="opacity" values="0.3;1;0.3" dur="4s" repeatCount="indefinite" />
      </circle>

      {/* Glassy highlight */}
      <ellipse cx="16" cy="13" rx="7" ry="4" fill="white" opacity={light ? 0.1 : 0.18}
        transform="rotate(-35 16 13)" />

      {/* Core */}
      <circle cx="22" cy="22" r="4"   fill={tc} opacity="0.12" />
      <circle cx="22" cy="22" r="1.8" fill={tc} opacity="0.7" />

      {/* ── "AllForAll" — animated gradient wordmark ── */}
      <text
        x="52" y="23"
        dominantBaseline="middle"
        fontFamily="system-ui,-apple-system,'Segoe UI',sans-serif"
        fontSize="21" fontWeight="800"
        fill={`url(#${gradId})`}
      >
        AllForAll
      </text>
    </svg>
  );
}
