// The compass rose drawn around VOR stations on aeronautical charts, turned for magnetic variation.
export function CompassRose({ className }: { className?: string }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg viewBox="-110 -110 220 220" className={className} fill="none" stroke="currentColor" strokeWidth="0.6" aria-hidden>
      <g transform="rotate(-12)">
        <circle r="100" />
        {ticks.map((deg) => (
          <line key={deg} y1="-100" y2={deg % 30 === 0 ? -89 : deg % 10 === 0 ? -93 : -96} transform={`rotate(${deg})`} />
        ))}
        {ticks.filter((deg) => deg % 30 === 0).map((deg) => (
          <text
            key={deg} y="-79" transform={`rotate(${deg})`} textAnchor="middle" fontSize="8"
            fill="currentColor" stroke="none"
          >
            {deg / 10}
          </text>
        ))}
        <path d="M0 -73V-12M-2.5 -66L0 -73L2.5 -66" />
      </g>
      <path d="M-5.2 -9H5.2L10.4 0L5.2 9H-5.2L-10.4 0Z" />
      <circle r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
