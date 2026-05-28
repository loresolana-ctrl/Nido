import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

const config = {
  high: { icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/30', label: 'HIGH' },
  medium: { icon: AlertCircle, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/30', label: 'MED' },
  low: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/30', label: 'LOW' },
};

export default function RedFlagItem({ severity, flag, detail, dark }) {
  const { icon: Icon, color, bg, border, label } = config[severity] || config.medium;
  return (
    <div className={`rounded-lg p-4 border flex gap-3 ${bg} ${border}`}>
      <div className="flex-shrink-0 mt-0.5">
        <Icon size={16} className={color} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs font-bold tracking-widest ${color}`}>{label}</span>
          <span className={`text-sm font-semibold ${dark ? 'text-slate-200' : 'text-slate-700'}`}>{flag}</span>
        </div>
        <p className={`text-sm leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{detail}</p>
      </div>
    </div>
  );
}
