import React from 'react';
import { WindmillType, WindmillPurpose } from '../types';
import { WINDMILL_TYPES } from '../data/windmillData';
import { Wind, Volume2, VolumeX, Eye, Target, Compass, Zap, Play, Square } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface WindAndEnvironmentControlsProps {
  currentPurpose: WindmillPurpose;
  onSelectPurpose: (purpose: WindmillPurpose) => void;
  windSpeedKmH: number;
  onUpdateWindSpeed: (speed: number) => void;
  showCenterOfMass: boolean;
  onToggleCenterOfMass: () => void;
  showForces: boolean;
  onToggleForces: () => void;
  showAirflow: boolean;
  onToggleAirflow: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isSpinning?: boolean;
  onToggleSpin?: () => void;
}

export const WindAndEnvironmentControls: React.FC<WindAndEnvironmentControlsProps> = ({
  currentPurpose,
  onSelectPurpose,
  windSpeedKmH,
  onUpdateWindSpeed,
  showCenterOfMass,
  onToggleCenterOfMass,
  showForces,
  onToggleForces,
  showAirflow,
  onToggleAirflow,
  isMuted,
  onToggleMute,
  isSpinning,
  onToggleSpin,
}) => {
  return (
    <div className="bg-[#fbfbfa] border-3 border-slate-900 rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#0f172a] flex flex-col gap-4">
      {/* Power Control Toggle Button */}
      {onToggleSpin && (
        <div className="flex items-center justify-between p-3 rounded-xl border-2 border-slate-900 bg-white shadow-[2px_2px_0px_0px_#0f172a]">
          <div className="flex flex-col">
            <span className="font-black text-sm uppercase text-slate-900">
              {isSpinning ? '⚡ Windmill Power: ON' : '🛑 Windmill Power: OFF'}
            </span>
            <span className="text-xs font-bold text-slate-600">
              {isSpinning
                ? 'Spinning under wind pressure!'
                : 'Paused for attaching and balancing blades!'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleSpin();
            }}
            className={`px-4 py-2 rounded-xl border-2 border-slate-900 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-[2px_2px_0px_0px_#0f172a] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none ${
              !isSpinning
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-900 animate-pulse'
                : 'bg-rose-400 hover:bg-rose-300 text-slate-900'
            }`}
          >
            {!isSpinning ? (
              <>
                <Play className="w-4 h-4 fill-slate-900" />
                <span>Turn ON</span>
              </>
            ) : (
              <>
                <Square className="w-4 h-4 fill-slate-900" />
                <span>Turn OFF</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* 1. Windmill Type Switcher */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Compass className="w-4 h-4 text-sky-600" />
            Select Windmill Type & Environment
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {WINDMILL_TYPES.map((type) => {
            const isSelected = currentPurpose === type.id;
            return (
              <button
                key={type.id}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectPurpose(type.id);
                }}
                className={`p-2.5 rounded-xl border-2 border-slate-900 text-left transition-all flex flex-col gap-0.5 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
                }`}
              >
                <span className="font-extrabold text-xs">{type.name}</span>
                <span className="text-[10px] font-bold text-slate-600">{type.targetOutputLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Wind Controller */}
      <div className="flex flex-col gap-2 pt-2 border-t-2 border-slate-900">
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
            <Wind className="w-4 h-4 text-sky-600" />
            Wind Speed: <span className="text-amber-600 text-sm font-black">{windSpeedKmH} km/h</span>
          </label>
          <button
            onClick={onToggleMute}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border-2 border-slate-900 shadow-[1px_1px_0px_0px_#0f172a] transition-all text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-600" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-700" />}
            <span>{isMuted ? 'Muted' : 'Sound'}</span>
          </button>
        </div>

        <input
          type="range"
          min="0"
          max="100"
          value={windSpeedKmH}
          onChange={(e) => onUpdateWindSpeed(Number(e.target.value))}
          className="w-full accent-sky-500 cursor-pointer h-2 bg-slate-200 rounded-lg border border-slate-900"
        />

        {/* Quick Wind Presets */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {[
            { label: 'Calm 🍃', speed: 10 },
            { label: 'Breeze 🌬️', speed: 35 },
            { label: 'Gale 💨', speed: 65 },
            { label: 'Storm ⛈️', speed: 90 },
          ].map((preset) => (
            <button
              key={preset.speed}
              onClick={() => {
                soundEngine.playClick();
                onUpdateWindSpeed(preset.speed);
              }}
              className={`py-1 px-2 rounded-xl text-[11px] font-black border-2 border-slate-900 transition-all cursor-pointer ${
                windSpeedKmH === preset.speed
                  ? 'bg-sky-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                  : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Physics Inspector Toggles */}
      <div className="pt-2 border-t-2 border-slate-900 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-slate-900 flex items-center gap-1 uppercase tracking-wider">
          <Eye className="w-4 h-4 text-indigo-600" /> Physics Visual Overlays:
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              onToggleCenterOfMass();
            }}
            className={`px-2.5 py-1 rounded-xl text-xs font-black border-2 border-slate-900 transition-all flex items-center gap-1 cursor-pointer ${
              showCenterOfMass
                ? 'bg-rose-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Center Mass
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              onToggleForces();
            }}
            className={`px-2.5 py-1 rounded-xl text-xs font-black border-2 border-slate-900 transition-all flex items-center gap-1 cursor-pointer ${
              showForces
                ? 'bg-amber-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Forces
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              onToggleAirflow();
            }}
            className={`px-2.5 py-1 rounded-xl text-xs font-black border-2 border-slate-900 transition-all flex items-center gap-1 cursor-pointer ${
              showAirflow
                ? 'bg-sky-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            Airflow
          </button>
        </div>
      </div>
    </div>
  );
};
