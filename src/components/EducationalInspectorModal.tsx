import React, { useState } from 'react';
import { X, BookOpen, Lightbulb, Compass, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface EducationalInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EducationalInspectorModal: React.FC<EducationalInspectorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [testWeight, setTestWeight] = useState<number>(0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#fbfbfa] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-[8px_8px_0px_0px_#0f172a] border-3 border-slate-900 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-300 text-slate-900 rounded-2xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 font-sans uppercase tracking-tight">Windmill Science Academy 🎓</h2>
              <p className="text-xs text-slate-700 font-bold">
                Learn how physics, aerodynamics, and balance turn wind into power!
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lesson Cards */}
        <div className="flex flex-col gap-5">
          {/* Lesson 1: Rotational Balance */}
          <div className="p-4 bg-amber-100 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex flex-col gap-3">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm">
              <Sparkles className="w-5 h-5 text-amber-700" />
              1. Why Do Unbalanced Windmills Wobble?
            </div>
            <p className="text-xs text-slate-800 font-medium leading-relaxed">
              When a blade spins around a central hub, it creates a pull called <strong>Centrifugal Force</strong>. If all blades have equal weight and equal angles (like a 3-blade triangle or 4-blade cross), all the pulls cancel out perfectly, and the center of mass sits right on the pivot!
            </p>
            <p className="text-xs text-slate-800 font-medium leading-relaxed">
              If one blade is heavier or missing, the <strong>Center of Mass shifts away from the center</strong>. As it spins, that heavy side yanks the tower left, right, up, and down every single loop—causing the tower to shake and wobble!
            </p>

            {/* Interactive Mini Experiment */}
            <div className="mt-2 p-3 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex flex-col gap-2">
              <span className="text-xs font-black text-slate-900 flex items-center justify-between">
                <span>🧪 Interactive Wobble Test: Move 1 Weight Off-Center</span>
                <span className="text-amber-700 font-black">{testWeight} cm Offset</span>
              </span>
              <input
                type="range"
                min="0"
                max="30"
                value={testWeight}
                onChange={(e) => setTestWeight(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 border border-slate-900 rounded-lg"
              />
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 pt-1">
                <span>Result: {testWeight === 0 ? '✨ Perfect Smooth Spin' : testWeight < 12 ? '〰️ Slight Wiggle' : '🌀 Violent Tower Wobble!'}</span>
                <span className="text-rose-700 font-black">Strain: +{testWeight * 3}%</span>
              </div>
            </div>
          </div>

          {/* Lesson 2: Aerodynamic Pitch Angle */}
          <div className="p-4 bg-sky-100 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm">
              <Lightbulb className="w-5 h-5 text-sky-700" />
              2. What is Blade Pitch Angle?
            </div>
            <p className="text-xs text-slate-800 font-medium leading-relaxed">
              Blade pitch is the angle at which the blade tilts against incoming wind.
            </p>
            <ul className="text-xs text-slate-800 font-medium list-disc list-inside space-y-1 pl-1">
              <li><strong>0° (Flat):</strong> Wind passes right past without pushing the blade. Zero rotation.</li>
              <li><strong>12° – 18° (Optimal Pitch):</strong> Wind gets pushed sideways, creating <em>aerodynamic lift</em> that drives the rotor fast!</li>
              <li><strong>45° (Feathered / Braking):</strong> High air resistance acts like an air brake to protect the turbine during severe storm winds.</li>
            </ul>
          </div>

          {/* Lesson 3: History of Windmills */}
          <div className="p-4 bg-emerald-100 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm">
              <Compass className="w-5 h-5 text-emerald-700" />
              3. From Flour Mills to Offshore Mega Turbines
            </div>
            <p className="text-xs text-slate-800 font-medium leading-relaxed">
              For hundreds of years, people used <strong>Dutch wooden windmills</strong> to grind wheat into flour and pump water out of flooded land. Today, giant <strong>3-blade carbon fiber wind turbines</strong> stand as tall as skyscrapers out in the ocean to generate clean electricity for millions of homes!
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t-2 border-slate-900 flex justify-end">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-black text-xs rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] transition-all cursor-pointer"
          >
            Got it, let's experiment! 🚀
          </button>
        </div>
      </div>
    </div>
  );
};
