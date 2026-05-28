export default function ScoreRing({ score, label, rationale, dark }) {
  const size = 88;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 10) * circumference;

  const color =
    score >= 8 ? '#22c55e' :
    score >= 6 ? '#3b82f6' :
    score >= 4 ? '#f59e0b' : '#ef4444';

  const bg = dark ? '#1e293b' : '#f1f5f9';

  return (
    <div className="group relative flex flex-col items-center gap-2">
      <div className="relative cursor-default">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={bg} strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="score-ring"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className={`text-xs font-semibold tracking-wide uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
        {label}
      </span>
      {rationale && (
        <div className={`absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-56 p-3 rounded-lg text-xs leading-relaxed z-50
          opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200
          ${dark ? 'bg-slate-700 text-slate-200 shadow-xl' : 'bg-white text-slate-600 shadow-xl border border-slate-200'}`}>
          {rationale}
        </div>
      )}
    </div>
  );
}
