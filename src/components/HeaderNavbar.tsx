import React from 'react';
import { Wind, BookOpen, Volume2, VolumeX, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface HeaderNavbarProps {
  onOpenAcademy: () => void;
  onResetApp: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const HeaderNavbar: React.FC<HeaderNavbarProps> = ({
  onOpenAcademy,
  onResetApp,
  isMuted,
  onToggleMute,
}) => {
  return (
    <header className="w-full bg-[#fbfbfa] border-b-2 border-slate-900 px-4 py-3 sticky top-0 z-30 shadow-[0_2px_0_0_#0f172a]">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand / Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-slate-900 flex items-center justify-center text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]">
            <Wind className="w-6 h-6 animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight font-serif">
                Windmill Lab
              </h1>
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-900 bg-amber-300 border-2 border-slate-900 px-2 py-0.5 rounded-md shadow-[1px_1px_0px_0px_#0f172a]">
                Kids Edition
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium hidden sm:block">
              Drag blades, test physics, and generate clean energy!
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenAcademy();
            }}
            className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] hover:translate-y-[-1px] active:translate-x-[0px] active:translate-y-[0px] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Science Guide 🎓</span>
          </button>

          <button
            onClick={onToggleMute}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all text-xs font-bold cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-4.5 h-4.5 text-rose-600" /> : <Volume2 className="w-4.5 h-4.5 text-emerald-700" />}
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              onResetApp();
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all text-xs font-bold cursor-pointer"
            title="Reset Everything (Remove All Blades)"
          >
            <RotateCcw className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
