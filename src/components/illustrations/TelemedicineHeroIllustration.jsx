/**
 * Lightweight inline isometric-style clinical & telemedicine SVG artwork
 * rendered in Botanical Teal, Sage Mint, and Soft Sky tokens.
 */
export function TelemedicineHeroIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 380 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Telemedicine consultation tablet, vitals pulse card, and verified health record illustration"
      style={{ width: '100%', maxWidth: 360, height: 'auto', display: 'block' }}
    >
      <defs>
        <linearGradient id="isoTealGrad" x1="40" y1="30" x2="340" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F766E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#15803D" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="screenGrad" x1="95" y1="45" x2="275" y2="225" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F0FDFA" />
        </linearGradient>
        <linearGradient id="badgeGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
      </defs>

      {/* Soft isometric ground platform */}
      <ellipse cx="190" cy="252" rx="146" ry="28" fill="url(#isoTealGrad)" />

      {/* Back floating card (Lab / Prescription) */}
      <g transform="translate(24, 92) skewY(-8)">
        <rect x="0" y="0" width="96" height="118" rx="18" fill="#FFFFFF" stroke="#DCE5E1" strokeWidth="1.5" />
        <rect x="14" y="16" width="34" height="34" rx="10" fill="#E0F2FE" />
        <path d="M26 26H36M31 21V31" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="14" y="62" width="68" height="8" rx="4" fill="#DCE5E1" />
        <rect x="14" y="78" width="52" height="7" rx="3.5" fill="#EDF2F0" />
        <rect x="14" y="93" width="60" height="7" rx="3.5" fill="#CCFBF1" />
      </g>

      {/* Center isometric consultation tablet */}
      <g transform="translate(94, 34)">
        <rect x="4" y="10" width="186" height="202" rx="26" fill="#0F766E" fillOpacity="0.12" />
        <rect x="0" y="0" width="186" height="202" rx="26" fill="url(#screenGrad)" stroke="#C3D2CC" strokeWidth="1.5" />

        {/* Top status bar inside tablet */}
        <rect x="16" y="16" width="62" height="20" rx="10" fill="#CCFBF1" />
        <circle cx="27" cy="26" r="4" fill="#0F766E" />
        <rect x="35" y="23" width="34" height="6" rx="3" fill="#0F766E" fillOpacity="0.65" />

        {/* Doctor Video Frame */}
        <rect x="16" y="46" width="154" height="92" rx="16" fill="#EDF7F5" stroke="#CCE8E2" />
        <circle cx="93" cy="82" r="21" fill="#0F766E" fillOpacity="0.18" />
        <circle cx="93" cy="77" r="10" fill="#0F766E" />
        <path d="M75 106C75 97.7157 81.7157 91 90 91H96C104.284 91 111 97.7157 111 106" fill="#0F766E" />
        {/* Stethoscope accent */}
        <circle cx="144" cy="64" r="10" fill="#FFFFFF" stroke="#DCE5E1" />
        <circle cx="144" cy="64" r="4" fill="#15803D" />

        {/* Live Pulse / Audio controls */}
        <rect x="16" y="148" width="154" height="38" rx="12" fill="#F6F8F7" stroke="#DCE5E1" />
        <path
          d="M28 167H46L52 157L59 177L66 162L72 167H94"
          stroke="#0F766E"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="108" y="156" width="52" height="22" rx="11" fill="url(#badgeGrad)" />
        <circle cx="122" cy="167" r="3.5" fill="#FFFFFF" />
        <rect x="130" y="164" width="20" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.9" />
      </g>

      {/* Right floating vitals card */}
      <g transform="translate(248, 72) skewY(7)">
        <rect x="0" y="0" width="108" height="122" rx="20" fill="#FFFFFF" stroke="#DCE5E1" strokeWidth="1.5" />
        <rect x="14" y="14" width="36" height="36" rx="12" fill="#DCFCE7" />
        <path
          d="M24 31C24 27.6863 26.6863 25 30 25C31.7 25 33.2 25.8 34 27C34.8 25.8 36.3 25 38 25C41.3137 25 44 27.6863 44 31C44 36.5 34 42 34 42C34 42 24 36.5 24 31Z"
          fill="#15803D"
        />
        <rect x="14" y="60" width="54" height="10" rx="5" fill="#10211E" fillOpacity="0.82" />
        <rect x="14" y="76" width="76" height="6" rx="3" fill="#94A3B8" fillOpacity="0.45" />
        <path
          d="M14 103L28 96L42 100L58 88L74 93L92 82"
          stroke="#15803D"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
