interface FarmIconProps {
  className?: string;
}

export function HenBadgeIcon({ className = 'w-7 h-7' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-hen-body" x1="18" y1="16" x2="46" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFF7F0" />
          <stop offset="100%" stopColor="#FFE1D1" />
        </linearGradient>
        <linearGradient id="eb-hen-wing" x1="22" y1="30" x2="40" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE4EC" />
          <stop offset="100%" stopColor="#F5B8CB" />
        </linearGradient>
        <linearGradient id="eb-hen-comb" x1="28" y1="6" x2="40" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF3D7F" />
          <stop offset="100%" stopColor="#C21869" />
        </linearGradient>
      </defs>

      {/* Legs & Feet */}
      <path
        d="M27 50V57M23 57H30M37 50V57M34 57H41"
        stroke="#E67E00"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Red Comb */}
      <path
        d="M24 18C23 12 28 9 31 12C33 7 40 7 41 13C45 12 47 16 44 20H24Z"
        fill="url(#eb-hen-comb)"
        stroke="#790033"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Tail Feathers */}
      <path
        d="M19 36C11 33 9 25 14 23C17 22 20 27 22 30"
        fill="#FFFFFF"
        stroke="#790033"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Plump Body & Head */}
      <path
        d="M20 35C20 24 26 16 35 16C43 16 47 22 47 29C47 33 49 36 49 41C49 48 42 53 33 53C24 53 18 47 18 40C18 38 19 36.5 20 35Z"
        fill="url(#eb-hen-body)"
        stroke="#790033"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Gloss Highlight on Crown */}
      <ellipse cx="34" cy="21" rx="6" ry="2.6" fill="#FFFFFF" opacity="0.9" />

      {/* Cute Wing */}
      <path
        d="M25 36C27 32 34 32 37 36C39 39 37 45 31 45C26 45 23 41 25 36Z"
        fill="url(#eb-hen-wing)"
        stroke="#790033"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M28 40.5C30 41.5 32.5 41.5 34.5 40"
        stroke="#C21869"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Red Wattle */}
      <path
        d="M44.5 30C46.5 30 48 32.5 46.5 35C45.5 36.5 43.2 35.8 43 33.8"
        fill="url(#eb-hen-comb)"
        stroke="#790033"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Golden Beak */}
      <path
        d="M46 25.5L54.5 28.5L46 31.8Z"
        fill="#FFB800"
        stroke="#790033"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Rosy Cheek */}
      <ellipse cx="40.5" cy="29.8" rx="2.6" ry="1.6" fill="#FF8AB8" opacity="0.7" />

      {/* Eye */}
      <circle cx="40.5" cy="25.5" r="2.6" fill="#3E001D" />
      <circle cx="41.3" cy="24.6" r="0.95" fill="#FFFFFF" />
    </svg>
  );
}

export function EggBadgeIcon({ className = 'w-7 h-7' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-egg-gold" x1="30" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0A6" />
          <stop offset="52%" stopColor="#FFC83D" />
          <stop offset="100%" stopColor="#E68A00" />
        </linearGradient>
        <linearGradient id="eb-egg-white" x1="14" y1="14" x2="39" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#FFF4E6" />
          <stop offset="100%" stopColor="#F5CFB0" />
        </linearGradient>
      </defs>

      {/* Soft Shadow Ground */}
      <ellipse cx="32" cy="54.5" rx="20" ry="3.8" fill="#790033" opacity="0.16" />

      {/* Back Golden Egg */}
      <g transform="rotate(14 40 34)">
        <path
          d="M40 12C48 12 54 26 54 36C54 46 47.7 52 40 52C32.3 52 26 46 26 36C26 26 32 12 40 12Z"
          fill="url(#eb-egg-gold)"
          stroke="#790033"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="35.5"
          cy="26"
          rx="3.2"
          ry="7.5"
          transform="rotate(-14 35.5 26)"
          fill="#FFFFFF"
          opacity="0.72"
        />
      </g>

      {/* Front Cream Egg */}
      <path
        d="M25.5 14C34.2 14 41 28.5 41 39C41 48.8 34 54.5 25.5 54.5C17 54.5 10 48.8 10 39C10 28.5 16.8 14 25.5 14Z"
        fill="url(#eb-egg-white)"
        stroke="#790033"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      {/* Crisp Glossy Shine on Front Egg */}
      <ellipse
        cx="19.5"
        cy="29.5"
        rx="3.8"
        ry="8.5"
        transform="rotate(-16 19.5 29.5)"
        fill="#FFFFFF"
      />
      <circle cx="22.8" cy="41.8" r="1.8" fill="#FFFFFF" opacity="0.85" />

      {/* Sparkle Accent */}
      <path
        d="M49 9L50.4 13.1L54.5 14.5L50.4 15.9L49 20L47.6 15.9L43.5 14.5L47.6 13.1L49 9Z"
        fill="#A8F000"
        stroke="#395700"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RsCoinsIcon({ className = 'w-11 h-11' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-coin-face" x1="12" y1="14" x2="40" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="55%" stopColor="#FFC700" />
          <stop offset="100%" stopColor="#E68A00" />
        </linearGradient>
        <linearGradient id="eb-coin-side" x1="30" y1="10" x2="56" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD84D" />
          <stop offset="100%" stopColor="#CC7A00" />
        </linearGradient>
      </defs>

      {/* Soft Shadow */}
      <ellipse cx="32" cy="54" rx="22" ry="4" fill="#790033" opacity="0.14" />

      {/* Right Coin Stack */}
      {[44, 37, 30, 23, 16].map((y, idx) => (
        <g key={y}>
          <ellipse cx="42" cy={y + 3.2} rx="12" ry="4.8" fill="#B86B00" />
          <ellipse
            cx="42"
            cy={y}
            rx="12"
            ry="4.8"
            fill={idx === 4 ? '#FFE46B' : 'url(#eb-coin-side)'}
            stroke="#9E5700"
            strokeWidth="1.2"
          />
          {idx === 4 && (
            <ellipse cx="42" cy={y} rx="8.2" ry="2.8" stroke="#D98B00" strokeWidth="1.1" />
          )}
        </g>
      ))}

      {/* Front Large Rs Coin */}
      <circle cx="24" cy="34" r="17" fill="#B86B00" />
      <circle
        cx="24"
        cy="32"
        r="16.5"
        fill="url(#eb-coin-face)"
        stroke="#A65E00"
        strokeWidth="1.5"
      />
      <circle cx="24" cy="32" r="12.5" stroke="#D98B00" strokeWidth="1.6" />
      <text
        x="24"
        y="37.2"
        textAnchor="middle"
        fill="#7A3E00"
        fontSize="13.5"
        fontWeight="900"
        fontFamily="Fredoka, Nunito, sans-serif"
      >
        Rs
      </text>
      <path
        d="M15 22C18 19 23 18 27 19"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function NestEggIcon({ className = 'w-11 h-11' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-nest-egg" x1="20" y1="8" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#FFEFE5" />
          <stop offset="100%" stopColor="#F2C8B3" />
        </linearGradient>
        <linearGradient id="eb-nest-bowl" x1="10" y1="34" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E69A3A" />
          <stop offset="55%" stopColor="#B86B1A" />
          <stop offset="100%" stopColor="#7A400D" />
        </linearGradient>
      </defs>

      {/* Soft Shadow */}
      <ellipse cx="32" cy="54" rx="22" ry="4" fill="#790033" opacity="0.14" />

      {/* Back Rim of Nest */}
      <ellipse cx="32" cy="39" rx="21" ry="8" fill="#8C4E12" />
      <ellipse cx="32" cy="39" rx="17" ry="5.5" fill="#633208" />

      {/* Hero Cream Egg inside Nest */}
      <path
        d="M32 9C40.8 9 46.5 22.5 46.5 32.5C46.5 41 40.2 44.5 32 44.5C23.8 44.5 17.5 41 17.5 32.5C17.5 22.5 23.2 9 32 9Z"
        fill="url(#eb-nest-egg)"
        stroke="#C2886E"
        strokeWidth="1.5"
      />
      <ellipse
        cx="26"
        cy="22"
        rx="3.4"
        ry="7"
        transform="rotate(-18 26 22)"
        fill="#FFFFFF"
        opacity="0.92"
      />

      {/* Front Woven Nest Bowl */}
      <path
        d="M11 38C11 47.5 20.4 53.5 32 53.5C43.6 53.5 53 47.5 53 38C47.5 42.5 40.2 44.5 32 44.5C23.8 44.5 16.5 42.5 11 38Z"
        fill="url(#eb-nest-bowl)"
        stroke="#6B3709"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Woven Twig Strokes */}
      <path
        d="M14 43C20 47.2 28 48.2 38 46.5M18 48.5C26 51.5 37 51.5 46 47.2M24 44.5C32 46 41 45 50 41.5"
        stroke="#F6BE65"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M10 38L6 35M54 38L58 34.5M13 44L8 43.5M51 44L56 43"
        stroke="#8C4E12"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GiftBoxIcon({ className = 'w-11 h-11' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-gift-box" x1="12" y1="26" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6AA8" />
          <stop offset="60%" stopColor="#FC2E7F" />
          <stop offset="100%" stopColor="#C21869" />
        </linearGradient>
        <linearGradient id="eb-gift-gold" x1="14" y1="8" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="55%" stopColor="#FFC700" />
          <stop offset="100%" stopColor="#E68A00" />
        </linearGradient>
      </defs>

      {/* Soft Shadow */}
      <ellipse cx="32" cy="55" rx="20" ry="3.8" fill="#790033" opacity="0.14" />

      {/* Ribbon Bow Loops */}
      <path
        d="M32 20C27 10 15 11 16 17.5C16.8 22.5 26 22 32 20Z"
        fill="url(#eb-gift-gold)"
        stroke="#B86B00"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 20C37 10 49 11 48 17.5C47.2 22.5 38 22 32 20Z"
        fill="url(#eb-gift-gold)"
        stroke="#B86B00"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Gift Box Body */}
      <rect
        x="12"
        y="29"
        width="40"
        height="24"
        rx="5"
        fill="url(#eb-gift-box)"
        stroke="#9A0F52"
        strokeWidth="1.4"
      />

      {/* Vertical Gold Ribbon on Body */}
      <rect x="27.5" y="29" width="9" height="24" fill="url(#eb-gift-gold)" />

      {/* Box Lid */}
      <rect
        x="9"
        y="20"
        width="46"
        height="11"
        rx="4"
        fill="#FF4E98"
        stroke="#9A0F52"
        strokeWidth="1.4"
      />
      <rect x="27.5" y="20" width="9" height="11" fill="url(#eb-gift-gold)" />

      {/* Gloss Highlight */}
      <rect x="13" y="22" width="11" height="2.6" rx="1.3" fill="#FFFFFF" opacity="0.65" />
      <circle cx="32" cy="20" r="3.4" fill="#FFD93D" stroke="#B86B00" strokeWidth="1.3" />
    </svg>
  );
}

export function PinkCalendarIcon({ className = 'w-11 h-11' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-cal-top" x1="10" y1="12" x2="54" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF75B0" />
          <stop offset="100%" stopColor="#C21869" />
        </linearGradient>
        <linearGradient id="eb-cal-body" x1="10" y1="24" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFE1EC" />
        </linearGradient>
      </defs>

      {/* Soft Shadow */}
      <ellipse cx="32" cy="54.5" rx="20" ry="3.5" fill="#790033" opacity="0.14" />

      {/* Calendar Body */}
      <rect
        x="10"
        y="15"
        width="44"
        height="38"
        rx="8"
        fill="url(#eb-cal-body)"
        stroke="#F48FB1"
        strokeWidth="1.8"
      />

      {/* Top Pink Header */}
      <path
        d="M10 23C10 18.58 13.58 15 18 15H46C50.42 15 54 18.58 54 23V28H10V23Z"
        fill="url(#eb-cal-top)"
      />

      {/* Ring Pins */}
      <rect x="20" y="9" width="5.5" height="12" rx="2.75" fill="#FFF0F6" stroke="#C21869" strokeWidth="1.5" />
      <rect x="38.5" y="9" width="5.5" height="12" rx="2.75" fill="#FFF0F6" stroke="#C21869" strokeWidth="1.5" />

      {/* Date Grid */}
      {[33, 41.5].map((y) =>
        [17, 26, 35, 44].map((x) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="5.5"
            height="5.5"
            rx="1.6"
            fill={x === 35 && y === 33 ? '#C21869' : '#FFA6C5'}
          />
        ))
      )}
    </svg>
  );
}

export function GreenBasketIcon({ className = 'w-7 h-7' }: FarmIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eb-bsk-body" x1="12" y1="26" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#268700" />
          <stop offset="100%" stopColor="#144D00" />
        </linearGradient>
      </defs>

      {/* Handles */}
      <path
        d="M20 27L27 11M44 27L37 11"
        stroke="#1B5E00"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Rim */}
      <rect x="7" y="25" width="50" height="8" rx="4" fill="#1E6B00" />

      {/* Basket Body */}
      <path
        d="M12 32H52L47.5 51C46.8 53.6 44.5 55.5 41.8 55.5H22.2C19.5 55.5 17.2 53.6 16.5 51L12 32Z"
        fill="url(#eb-bsk-body)"
      />

      {/* Slots */}
      <rect x="21" y="37" width="4.2" height="13" rx="2.1" fill="#A8F000" opacity="0.85" />
      <rect x="30" y="37" width="4.2" height="13" rx="2.1" fill="#A8F000" opacity="0.85" />
      <rect x="39" y="37" width="4.2" height="13" rx="2.1" fill="#A8F000" opacity="0.85" />
    </svg>
  );
}

