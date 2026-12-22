import React, { useMemo } from 'react';
import { ArrowRight, Snowflake, Play, Pause, Sparkles } from 'lucide-react';
import festiveStadiumImg from '../assets/images/ccl_festive_cricket_newyear_1797953025596.jpg';

/**
 * Prominent ambient snowfall & champagne-gold starlight overlay.
 * Mixes crisp 6-point SVG snowflakes (visible on both light and dark surfaces)
 * with warm glowing gold flecks. Compositor-only & respects prefers-reduced-motion.
 */
export const FestiveSnowfall: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const flakes = useMemo(() => {
    const count = 42;
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 41) % 100;
      const isStar = i % 6 === 0;
      const isDetailedFlake = !isStar && i % 2 === 0;
      const size = isStar ? 8 + (i % 5) * 2 : isDetailedFlake ? 12 + (i % 5) * 3 : 5 + (i % 4) * 1.5;
      return {
        id: i,
        left: `${(i * 2.4 + (seed % 5)) % 98}%`,
        size,
        duration: 9.5 + (i % 7) * 1.8,
        delay: -(i * 0.9),
        drift: (i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 10),
        opacity: isStar ? 0.85 : isDetailedFlake ? 0.82 : 0.72,
        isStar,
        isDetailedFlake,
      };
    });
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-30 print:hidden"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="ccl-snowflake fixed top-0 flex items-center justify-center"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              '--flake-drift': `${flake.drift}px`,
              '--flake-opacity': flake.opacity,
            } as React.CSSProperties
          }
        >
          {flake.isStar ? (
            <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_0_5px_rgba(251,191,36,0.9)]" fill="#fde68a">
              <path d="M12 1.5L14.3 9.2L22 12L14.3 14.8L12 22.5L9.7 14.8L2 12L9.7 9.2L12 1.5Z" />
            </svg>
          ) : flake.isDetailedFlake ? (
            <svg
              viewBox="0 0 24 24"
              className="w-full h-full drop-shadow-[0_1px_2px_rgba(15,23,42,0.35)]"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            >
              <line x1="12" y1="2" x2="12" y2="22" />
              <line x1="3.34" y1="7" x2="20.66" y2="17" />
              <line x1="20.66" y1="7" x2="3.34" y2="17" />
              <polyline points="9.5,4.8 12,7 14.5,4.8" />
              <polyline points="9.5,19.2 12,17 14.5,19.2" />
              <polyline points="5.2,10.5 7.5,9.5 6.8,7" />
              <polyline points="18.8,13.5 16.5,14.5 17.2,17" />
            </svg>
          ) : (
            <span
              className="w-full h-full rounded-full block"
              style={{
                background: 'radial-gradient(circle, #ffffff 0%, #dbeafe 70%, transparent 100%)',
                boxShadow: '0 0 4px rgba(15,23,42,0.22)',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};

/**
 * Playful crisp Santa Hat SVG perched on the corner of the Header logo.
 */
export const FestiveLogoHat: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 48 40"
    className="absolute -top-3.5 -left-3 w-8 h-7 sm:w-9 sm:h-8 -rotate-12 pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] z-10 print:hidden"
    fill="none"
  >
    <path
      d="M8 29 C10 13 21 5 35 12 C39 14 42 18 42 22 C35 20 30 22 27 29 Z"
      fill="#dc2626"
    />
    <path
      d="M12 27 C14 14 23 8 34 14"
      stroke="#f87171"
      strokeWidth="2.5"
      strokeLinecap="round"
      opacity="0.65"
    />
    <rect x="4" y="27" width="28" height="7" rx="3.5" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
    <circle cx="42.5" cy="23.5" r="4.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
  </svg>
);

/**
 * Prominent evergreen pine garland with glowing fairy bulbs & dangling baubles
 * draped right along the bottom edge of the Header (adds zero layout height).
 */
export const FestiveGarland: React.FC = () => {
  const bulbs = useMemo(() => {
    const palette = [
      { core: '#fde047', halo: 'rgba(250, 204, 21, 0.5)' },
      { core: '#ef4444', halo: 'rgba(239, 68, 68, 0.55)' },
      { core: '#fffbeb', halo: 'rgba(254, 243, 199, 0.55)' },
      { core: '#22c55e', halo: 'rgba(34, 197, 94, 0.5)' },
      { core: '#f59e0b', halo: 'rgba(245, 158, 11, 0.55)' },
    ];
    return Array.from({ length: 24 }, (_, idx) => {
      const x = 30 + idx * 60;
      const y = idx % 2 === 0 ? 15 : 22;
      const theme = palette[idx % palette.length];
      const hasBauble = idx % 4 === 1;
      return {
        idx,
        x,
        y,
        core: theme.core,
        halo: theme.halo,
        hasBauble,
        baubleColor: idx % 8 === 1 ? '#dc2626' : '#eab308',
        delay: `${(idx * 0.24) % 3.0}s`,
        duration: `${1.8 + (idx % 4) * 0.55}s`,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-full w-full overflow-hidden h-9 z-20 print:hidden"
    >
      <svg
        viewBox="0 0 1440 38"
        preserveAspectRatio="none"
        className="w-full h-full block"
        fill="none"
      >
        {/* Lush evergreen scalloped garland base */}
        <path
          d="M0 3 Q30 22 60 3 T120 3 T180 3 T240 3 T300 3 T360 3 T420 3 T480 3 T540 3 T600 3 T660 3 T720 3 T780 3 T840 3 T900 3 T960 3 T1020 3 T1080 3 T1140 3 T1200 3 T1260 3 T1320 3 T1380 3 T1440 3"
          stroke="#065f46"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M0 3 Q30 22 60 3 T120 3 T180 3 T240 3 T300 3 T360 3 T420 3 T480 3 T540 3 T600 3 T660 3 T720 3 T780 3 T840 3 T900 3 T960 3 T1020 3 T1080 3 T1140 3 T1200 3 T1260 3 T1320 3 T1380 3 T1440 3"
          stroke="#10b981"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        {/* Golden wire accent */}
        <path
          d="M0 4 Q30 16 60 4 T120 4 T180 4 T240 4 T300 4 T360 4 T420 4 T480 4 T540 4 T600 4 T660 4 T720 4 T780 4 T840 4 T900 4 T960 4 T1020 4 T1080 4 T1140 4 T1200 4 T1260 4 T1320 4 T1380 4 T1440 4"
          stroke="#fbbf24"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        {bulbs.map((bulb) => (
          <g key={bulb.idx}>
            <line
              x1={bulb.x}
              y1={bulb.y - 9}
              x2={bulb.x}
              y2={bulb.y - 3}
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            {/* Soft warm glowing halo */}
            <circle
              cx={bulb.x}
              cy={bulb.y}
              r="8.5"
              fill={bulb.halo}
              className="ccl-fairy-bulb"
              style={{ animationDelay: bulb.delay, animationDuration: bulb.duration }}
            />
            {/* Bright bulb core */}
            <circle
              cx={bulb.x}
              cy={bulb.y}
              r="4.2"
              fill={bulb.core}
              className="ccl-fairy-bulb"
              style={{ animationDelay: bulb.delay, animationDuration: bulb.duration }}
            />
            {/* Optional dangling bauble */}
            {bulb.hasBauble && (
              <g>
                <line
                  x1={bulb.x + 28}
                  y1="4"
                  x2={bulb.x + 28}
                  y2="24"
                  stroke="#fcd34d"
                  strokeWidth="1"
                />
                <circle
                  cx={bulb.x + 28}
                  cy="28"
                  r="5.5"
                  fill={bulb.baubleColor}
                  stroke="#fde68a"
                  strokeWidth="1"
                />
                <circle cx={bulb.x + 26.2} cy="26.2" r="1.4" fill="#ffffff" opacity="0.65" />
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

/**
 * Prominent non-sticky Christmas & New Year 2027 announcement strip right under the SportsTicker.
 * Visible on every page immediately at the top without bloating sticky mobile header height.
 */
export const FestiveTopBanner: React.FC<{
  onRegister: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
}> = ({ onRegister, snowEnabled, onToggleSnow }) => {
  return (
    <div className="relative bg-gradient-to-r from-[#072a20] via-[#7f1d1d] to-[#072a20] text-white border-y-2 border-amber-400/75 overflow-hidden print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 relative z-10">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="text-amber-200 font-black">
            Merry Christmas &amp; Happy New Year <span className="tabular-nums">2027</span>
          </span>
          <span className="hidden md:inline text-white/40" aria-hidden="true">|</span>
          <span className="hidden md:inline text-white/95 font-medium">
            Celebrate the season on the pitch — Season 2 cricket trial slots are open nationwide.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSnow}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-100 text-xs font-semibold border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
            aria-pressed={snowEnabled}
            title={snowEnabled ? 'Pause snowfall animation' : 'Resume snowfall animation'}
          >
            <Snowflake className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span>{snowEnabled ? 'Snow On' : 'Snow Off'}</span>
          </button>

          <button
            type="button"
            onClick={onRegister}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-black transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>Register for 2027</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface FestiveGreetingBannerProps {
  onRegister: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
}

/**
 * High-visibility editorial Christmas & New Year 2027 greeting centerpiece on the Home page.
 */
export const FestiveGreetingBanner: React.FC<FestiveGreetingBannerProps> = ({
  onRegister,
  snowEnabled,
  onToggleSnow,
}) => {
  return (
    <section className="py-10 sm:py-14 bg-gradient-to-b from-[#0b1b17] via-[#0f172a] to-slate-100 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#07261e] via-[#3b0f18] to-[#0f172a] text-white shadow-2xl border-2 border-amber-400/50">
          {/* Background Festive Cricket Stadium Visual */}
          <img
            src={festiveStadiumImg}
            alt="Floodlit cricket stadium with golden New Year fireworks in the winter sky"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
          />

          {/* Measured Contrast Scrim keeping Golden Fireworks bright */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#051a14]/95 via-[#071f1a]/78 to-[#0b1224]/30" />

          {/* Champagne Gold Double-Hairline Inner Frame */}
          <div
            aria-hidden="true"
            className="absolute inset-3 sm:inset-4 rounded-2xl border border-amber-300/40 pointer-events-none"
          />

          {/* Decorative Hanging Ornaments & Pine Branches (Top Right) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 190"
            className="hidden sm:block absolute top-0 right-0 w-56 md:w-72 h-44 md:h-52 pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
            fill="none"
          >
            {/* Pine boughs */}
            <path d="M260 0 C210 38 160 52 95 40" stroke="#10b981" strokeWidth="3" strokeOpacity="0.85" />
            <path d="M260 18 C215 58 188 80 158 122" stroke="#059669" strokeWidth="2.5" strokeOpacity="0.75" />
            <path d="M260 0 C228 28 205 64 198 106" stroke="#34d399" strokeWidth="1.5" strokeOpacity="0.6" />

            {/* Hanging red bauble 1 */}
            <line x1="196" y1="22" x2="196" y2="74" stroke="#fcd34d" strokeWidth="1.5" />
            <rect x="191" y="72" width="10" height="5" rx="1.5" fill="#fbbf24" />
            <circle cx="196" cy="92" r="16" fill="#dc2626" stroke="#fde68a" strokeWidth="2" />
            <circle cx="190" cy="86" r="4" fill="#fecaca" opacity="0.7" />

            {/* Hanging gold bauble 2 */}
            <line x1="146" y1="36" x2="146" y2="96" stroke="#fcd34d" strokeWidth="1.5" />
            <rect x="142" y="94" width="8" height="4.5" rx="1.5" fill="#fbbf24" />
            <circle cx="146" cy="112" r="13" fill="#d97706" stroke="#fef08a" strokeWidth="1.8" />
            <circle cx="141" cy="107" r="3" fill="#fef9c3" opacity="0.75" />

            {/* Hanging green bauble 3 */}
            <line x1="108" y1="40" x2="108" y2="72" stroke="#fcd34d" strokeWidth="1.2" />
            <circle cx="108" cy="82" r="9.5" fill="#059669" stroke="#fde68a" strokeWidth="1.5" />
            <circle cx="104.5" cy="78.5" r="2.2" fill="#a7f3d0" opacity="0.75" />

            {/* Festive Stars */}
            <path
              d="M232 42 L235.5 52 L246 53 L238 59.8 L240.5 70 L232 64.2 L223.5 70 L226 59.8 L218 53 L228.5 52 Z"
              fill="#fde047"
            />
            <path
              d="M168 18 L170 23.5 L176 24 L171.5 28 L172.8 33.5 L168 30.2 L163.2 33.5 L164.5 28 L160 24 L166 23.5 Z"
              fill="#fef08a"
            />
            <path
              d="M82 54 L83.8 59 L89 59.5 L85 63 L86.2 68 L82 65 L77.8 68 L79 63 L75 59.5 L80.2 59 Z"
              fill="#fcd34d"
            />
          </svg>

          {/* Content */}
          <div className="relative z-10 px-6 py-11 sm:px-10 sm:py-14 lg:px-14 lg:py-16 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-extrabold text-amber-300 tracking-wide mb-3">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Merry Christmas</span>
              <span aria-hidden="true" className="text-amber-300/60">·</span>
              <span className="tabular-nums">Happy New Year 2027</span>
            </div>

            <h2
              className="text-3xl sm:text-4xl lg:text-[46px] font-black text-white leading-[1.08] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Season’s Greetings &amp; a Champion{' '}
              <span className="text-amber-300 tabular-nums">2027</span>
            </h2>

            <p className="mt-4 text-sm sm:text-base lg:text-lg text-slate-100 leading-relaxed max-w-xl font-medium">
              Wishing every aspiring cricketer, coach, and family a joyful Christmas and a victorious New Year. Kick off 2027 with Champion Cricket League Season 2 trials across India.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRegister}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-lg"
              >
                <span className="tabular-nums">Register for 2027 Trials</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onToggleSnow}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm border border-white/30 transition-colors duration-150 cursor-pointer whitespace-nowrap"
                aria-pressed={snowEnabled}
              >
                <Snowflake className="w-4 h-4 text-amber-200 shrink-0" />
                {snowEnabled ? (
                  <>
                    <span>Pause Snowfall</span>
                    <Pause className="w-3.5 h-3.5 opacity-85 shrink-0" />
                  </>
                ) : (
                  <>
                    <span>Resume Snowfall</span>
                    <Play className="w-3.5 h-3.5 opacity-85 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
