import React from 'react';
import { PhysicsMetrics, WindmillType } from '../types';
import { Gauge, Activity, AlertTriangle, ShieldCheck, Zap, Wheat, Droplets, Sparkles } from 'lucide-react';

interface PhysicsDashboardProps {
  physics: PhysicsMetrics;
  windmillType: WindmillType;
  workCompleted: number;
}

export const PhysicsDashboard: React.FC<PhysicsDashboardProps> = ({
  physics,
  windmillType,
  workCompleted,
}) => {
  const getBalanceBadge = () => {
    if (physics.balancePercentage > 85) {
      return {
        label: 'Perfect Balance ✨',
        desc: 'Rotor spins smoothly with zero wobble!',
        bgColor: 'bg-emerald-200 border-slate-900 text-slate-900',
        icon: ShieldCheck,
      };
    } else if (physics.balancePercentage > 50) {
      return {
        label: 'Slight Wiggle 〰️',
        desc: 'Minor vibration. Still produces power.',
        bgColor: 'bg-amber-200 border-slate-900 text-slate-900',
        icon: Activity,
      };
    } else {
      return {
        label: 'Super Wobbly! 🌀',
        desc: 'Severe wobble! Unbalanced weights cause heavy shaking!',
        bgColor: 'bg-rose-200 border-slate-900 text-slate-900',
        icon: AlertTriangle,
      };
    }
  };

  const badge = getBalanceBadge();
  const BadgeIcon = badge.icon;

  const targetMax = windmillType.targetMax;
  const progressPercent = Math.min(100, Math.round((workCompleted / targetMax) * 100));

  return (
    <div className="bg-[#fbfbfa] border-3 border-slate-900 rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#0f172a] flex flex-col gap-4">
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2.5">
        <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-sans">
          <Gauge className="w-4 h-4 text-emerald-600" />
          Live Physics & Power Monitor
        </h3>
        <span className="text-xs font-bold text-slate-700">
          Mass: <strong className="text-slate-900 font-black">{physics.totalMassKg} kg</strong>
        </span>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* RPM Gauge Box */}
        <div className="p-3 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col justify-between">
          <span className="text-[11px] font-black text-slate-700 uppercase">Rotor Speed</span>
          <div className="flex items-baseline gap-1 my-1">
            <span className="text-2xl font-black text-slate-900">{physics.calculatedRPM}</span>
            <span className="text-xs font-bold text-slate-600">RPM</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full border border-slate-900 overflow-hidden">
            <div
              className="bg-emerald-400 h-full transition-all duration-300"
              style={{ width: `${Math.min(100, (physics.calculatedRPM / 150) * 100)}%` }}
            />
          </div>
        </div>

        {/* Output Power Box */}
        <div className="p-3 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col justify-between">
          <span className="text-[11px] font-black text-slate-700 uppercase">Power Output</span>
          <div className="flex items-baseline gap-1 my-1">
            <span className="text-2xl font-black text-amber-600">{physics.outputPowerKW}</span>
            <span className="text-xs font-bold text-slate-600">kW</span>
          </div>
          <span className="text-[10px] text-slate-600 font-bold">
            ~ {physics.outputPerMinute} {windmillType.targetOutputUnit}/min
          </span>
        </div>

        {/* Center of Mass Offset */}
        <div className="p-3 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col justify-between">
          <span className="text-[11px] font-black text-slate-700 uppercase">Weight Offset</span>
          <div className="flex items-baseline gap-1 my-1">
            <span className="text-2xl font-black text-sky-700">
              {Math.abs(physics.centerOfMassX) + Math.abs(physics.centerOfMassY)}
            </span>
            <span className="text-xs font-bold text-slate-600">cm</span>
          </div>
          <span className="text-[10px] text-slate-600 font-bold">
            From Center Pivot
          </span>
        </div>

        {/* Structural Strain */}
        <div className="p-3 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col justify-between">
          <span className="text-[11px] font-black text-slate-700 uppercase">Tower Strain</span>
          <div className="flex items-baseline gap-1 my-1">
            <span
              className={`text-2xl font-black ${
                physics.structuralStrain > 70 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {physics.structuralStrain}%
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full border border-slate-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                physics.structuralStrain > 70 ? 'bg-rose-500' : 'bg-sky-400'
              }`}
              style={{ width: `${physics.structuralStrain}%` }}
            />
          </div>
        </div>
      </div>

      {/* Balance Status Banner */}
      <div className={`p-3 rounded-xl border-2 shadow-[2px_2px_0px_0px_#0f172a] flex items-center gap-3 ${badge.bgColor}`}>
        <BadgeIcon className="w-6 h-6 shrink-0" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs">{badge.label}</span>
            <span className="font-black text-xs">{physics.balancePercentage}% Smooth</span>
          </div>
          <p className="text-[11px] font-medium opacity-90 mt-0.5">{badge.desc}</p>
        </div>
      </div>

      {/* Purpose Target Work Progress */}
      <div className="p-3.5 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
          <span className="flex items-center gap-1.5">
            {windmillType.id === 'grain' && <Wheat className="w-4 h-4 text-amber-600" />}
            {windmillType.id === 'electricity' && <Zap className="w-4 h-4 text-amber-600" />}
            {windmillType.id === 'water' && <Droplets className="w-4 h-4 text-sky-600" />}
            {windmillType.id === 'scifi' && <Sparkles className="w-4 h-4 text-purple-600" />}
            {windmillType.targetOutputLabel}
          </span>
          <span>
            <strong className="text-amber-600 font-black">{Math.round(workCompleted)}</strong> / {targetMax} {windmillType.targetOutputUnit}
          </span>
        </div>

        <div className="w-full bg-slate-200 h-3 rounded-full border-2 border-slate-900 overflow-hidden">
          <div
            className="bg-amber-400 h-full transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};
