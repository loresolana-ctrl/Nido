export default function MetricCard({ label, value, icon: Icon, dark, accent }) {
  const missing = value === 'DATA_MISSING' || !value;
  return (
    <div className={`rounded-xl p-4 flex flex-col gap-2 border transition-all
      ${dark
        ? 'bg-slate-800/60 border-slate-700 hover:border-slate-600'
        : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'}`}>
      <div className="flex items-center gap-2">
        {Icon && <Icon size={14} className={dark ? 'text-slate-400' : 'text-slate-400'} />}
        <span className={`text-xs font-medium uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          {label}
        </span>
      </div>
      <span className={`text-lg font-bold ${missing
        ? 'text-amber-500 text-sm font-medium'
        : accent || (dark ? 'text-slate-100' : 'text-slate-800')}`}>
        {missing ? '— Data Missing' : value}
      </span>
    </div>
  );
}
