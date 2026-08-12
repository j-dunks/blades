import React, { useState } from 'react';
import { BladeSlot, BladeMaterial, BladeType } from '../types';
import { BLADE_TYPES } from '../data/windmillData';
import { Sparkles, Trash2, Wand2, Info, ChevronDown, ChevronUp, Move, SlidersHorizontal, Plus } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface BladeStudioProps {
  slots: BladeSlot[];
  onUpdateSlots: (newSlots: BladeSlot[]) => void;
  selectedMaterial: BladeMaterial;
  onSelectMaterial: (mat: BladeMaterial) => void;
  pitchAngle: number;
  onUpdatePitch: (pitch: number) => void;
  lengthScale: number;
  onUpdateLength: (length: number) => void;
  balancePercentage: number;
  onAttachBladeToNextOpen?: (mat: BladeMaterial) => void;
}

export const BladeStudio: React.FC<BladeStudioProps> = ({
  slots,
  onUpdateSlots,
  selectedMaterial,
  onSelectMaterial,
  pitchAngle,
  onUpdatePitch,
  lengthScale,
  onUpdateLength,
  balancePercentage,
  onAttachBladeToNextOpen,
}) => {
  const [activeTab, setActiveTab] = useState<'rack' | 'sockets'>('rack');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeBladeCount = slots.filter((s) => s.bladeTypeId !== null).length;

  // Preset Builders
  const applyPresetCount = (count: number) => {
    soundEngine.playClick();
    const newSlots: BladeSlot[] = Array.from({ length: 12 }, (_, i) => ({
      slotIndex: i,
      angleDeg: i * 30,
      bladeTypeId: null,
      lengthScale,
      pitchAngle,
    }));

    const step = 12 / count;
    for (let c = 0; c < count; c++) {
      const idx = Math.round(c * step) % 12;
      newSlots[idx].bladeTypeId = selectedMaterial;
    }

    onUpdateSlots(newSlots);
  };

  const handleClearAll = () => {
    soundEngine.playClick();
    const newSlots: BladeSlot[] = Array.from({ length: 12 }, (_, i) => ({
      slotIndex: i,
      angleDeg: i * 30,
      bladeTypeId: null,
      lengthScale,
      pitchAngle,
    }));
    onUpdateSlots(newSlots);
  };

  const handleAutoBalance = () => {
    soundEngine.playClick();
    const usedBlades = slots.filter((s) => s.bladeTypeId !== null);
    if (usedBlades.length === 0) {
      applyPresetCount(3);
      return;
    }

    const count = usedBlades.length;
    const mat = usedBlades[0].bladeTypeId || selectedMaterial;

    const newSlots: BladeSlot[] = Array.from({ length: 12 }, (_, i) => ({
      slotIndex: i,
      angleDeg: i * 30,
      bladeTypeId: null,
      lengthScale,
      pitchAngle,
    }));

    if (count === 1) {
      newSlots[0].bladeTypeId = mat;
      newSlots[6].bladeTypeId = mat;
    } else {
      const step = 12 / count;
      for (let c = 0; c < count; c++) {
        const idx = Math.round(c * step) % 12;
        newSlots[idx].bladeTypeId = mat;
      }
    }

    onUpdateSlots(newSlots);
  };

  const toggleSlotBlade = (slotIndex: number) => {
    soundEngine.playClick();
    const newSlots = slots.map((slot) => {
      if (slot.slotIndex === slotIndex) {
        return {
          ...slot,
          bladeTypeId: slot.bladeTypeId ? null : selectedMaterial,
          lengthScale,
          pitchAngle,
        };
      }
      return slot;
    });
    onUpdateSlots(newSlots);
  };

  const handleAttachBlade = (mat: BladeMaterial) => {
    soundEngine.playClick();
    onSelectMaterial(mat);
    if (onAttachBladeToNextOpen) {
      onAttachBladeToNextOpen(mat);
    } else {
      // Find open slot
      const firstOpenIndex = slots.findIndex((s) => s.bladeTypeId === null);
      if (firstOpenIndex !== -1) {
        const newSlots = [...slots];
        newSlots[firstOpenIndex] = {
          ...newSlots[firstOpenIndex],
          bladeTypeId: mat,
          lengthScale,
          pitchAngle,
        };
        onUpdateSlots(newSlots);
      }
    }
  };

  const selectedBladeDef = BLADE_TYPES.find((b) => b.id === selectedMaterial)!;

  return (
    <div className="bg-[#fbfbfa] border-3 border-slate-900 rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#0f172a] flex flex-col gap-4">
      {/* Workshop Header & Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-900 pb-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2 font-serif tracking-tight">
            <Wand2 className="w-5 h-5 text-amber-500" />
            Blade Tray & Workshop
          </h2>
          <p className="text-xs text-slate-600 font-medium">
            Drag blades directly onto the windmill stage or tap to attach!
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl border-2 border-slate-900">
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('rack');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
              activeTab === 'rack'
                ? 'bg-amber-300 text-slate-900 shadow-[1px_1px_0px_0px_#0f172a]'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Blade Rack
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('sockets');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
              activeTab === 'sockets'
                ? 'bg-amber-300 text-slate-900 shadow-[1px_1px_0px_0px_#0f172a]'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            12 Socket Map
          </button>
        </div>
      </div>

      {/* Tab 1: Draggable Blade Palette Tray */}
      {activeTab === 'rack' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1">
              <Move className="w-3.5 h-3.5 text-amber-600" />
              Available Blades ({BLADE_TYPES.length} Types)
            </span>
            <span className="text-xs font-bold text-slate-700">
              Hub Slots: <strong className="text-amber-600 font-black">{activeBladeCount}/12</strong> Attached
            </span>
          </div>

          {/* Grid of Draggable Blade Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BLADE_TYPES.map((blade) => {
              const isSelected = selectedMaterial === blade.id;
              const countOnHub = slots.filter((s) => s.bladeTypeId === blade.id).length;

              return (
                <div
                  key={blade.id}
                  draggable={true}
                  onDragStart={(e) => {
                    soundEngine.playClick();
                    e.dataTransfer.setData('text/plain', blade.id);
                    e.dataTransfer.effectAllowed = 'copy';
                    onSelectMaterial(blade.id);
                  }}
                  onClick={() => onSelectMaterial(blade.id)}
                  className={`p-3 rounded-xl border-2 transition-all flex flex-col justify-between gap-2.5 cursor-grab active:cursor-grabbing group relative select-none ${
                    isSelected
                      ? 'bg-amber-100 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]'
                      : 'bg-white border-slate-900 hover:bg-slate-50 shadow-[2px_2px_0px_0px_#0f172a]'
                  }`}
                >
                  {/* Active Count Badge */}
                  {countOnHub > 0 && (
                    <span className="absolute -top-2 -right-2 bg-emerald-400 text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full border-2 border-slate-900 shadow-[1px_1px_0px_0px_#0f172a]">
                      x{countOnHub}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-xs text-slate-900 group-hover:text-amber-700">
                        {blade.name}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border-2 border-slate-900 shrink-0"
                        style={{ backgroundColor: blade.colorPrimary }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1 font-medium line-clamp-1">
                      {blade.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-700 pt-1.5 border-t border-slate-200">
                    <span>{blade.massKg} kg</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAttachBlade(blade.id);
                      }}
                      className="px-2 py-0.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold rounded-md border-2 border-slate-900 shadow-[1px_1px_0px_0px_#0f172a] active:translate-x-[0px] active:translate-y-[0px] transition-all flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      Attach
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Symmetry Buttons */}
          <div className="pt-2 border-t-2 border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Quick Symmetry:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  onClick={() => applyPresetCount(cnt)}
                  className="px-3 py-1 bg-white hover:bg-amber-200 text-slate-900 font-extrabold text-xs rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] transition-all"
                >
                  {cnt} Blades
                </button>
              ))}

              <button
                onClick={handleAutoBalance}
                className="px-3 py-1 bg-emerald-300 hover:bg-emerald-200 text-slate-900 font-extrabold text-xs rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] transition-all flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Balance
              </button>

              <button
                onClick={handleClearAll}
                className="px-3 py-1 bg-rose-200 hover:bg-rose-300 text-rose-900 font-extrabold text-xs rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:translate-x-[-1px] transition-all flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Custom Hub Sockets Map */}
      {activeTab === 'sockets' && (
        <div className="flex flex-col sm:flex-row gap-6 items-center">
          <div className="relative w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-slate-900 border-4 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] flex items-center justify-center shrink-0">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-amber-400 border-2 border-slate-900 flex items-center justify-center text-slate-900 font-black text-xs shadow-inner">
                Hub
              </div>
            </div>

            {/* 12 Sockets around circle */}
            {slots.map((slot) => {
              const rad = ((slot.angleDeg - 90) * Math.PI) / 180;
              const radius = 72;
              const x = Math.cos(rad) * radius;
              const y = Math.sin(rad) * radius;

              const isFilled = slot.bladeTypeId !== null;

              return (
                <button
                  key={slot.slotIndex}
                  onClick={() => toggleSlotBlade(slot.slotIndex)}
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  title={`Socket ${slot.slotIndex + 1} (${slot.angleDeg}°)`}
                  className={`absolute w-7 h-7 rounded-full flex items-center justify-center font-black text-[10px] transition-all border-2 border-slate-900 ${
                    isFilled
                      ? 'bg-amber-400 text-slate-900 scale-110 shadow-[2px_2px_0px_0px_#0f172a]'
                      : 'bg-slate-700 text-slate-300 hover:bg-amber-300 hover:text-slate-900'
                  }`}
                >
                  {isFilled ? '★' : `${slot.slotIndex + 1}`}
                </button>
              );
            })}
          </div>

          <div className="flex-1 flex flex-col gap-3">
            <div className="p-3 bg-amber-100 rounded-xl border-2 border-slate-900 text-xs text-slate-900 font-medium leading-relaxed shadow-[2px_2px_0px_0px_#0f172a]">
              <span className="font-black flex items-center gap-1 text-slate-900 mb-1">
                <Info className="w-4 h-4 text-amber-700" /> Manual Socketing Mode
              </span>
              Click any of the 12 circular socket buttons on the wheel to attach or detach a blade! Try mixing heavy steel blades with lightweight carbon blades to test wobble physics.
            </div>

            <div className="flex items-center justify-between text-xs font-black text-slate-800">
              <span>Blades Attached: {activeBladeCount} / 12</span>
              <span>
                Balance Score:{' '}
                <strong className={balancePercentage > 80 ? 'text-emerald-700' : 'text-amber-700'}>
                  {balancePercentage}%
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Advanced Tuning Section (Pitch Angle Slider & Length Scale) */}
      <div className="pt-2 border-t-2 border-slate-900">
        <button
          onClick={() => {
            soundEngine.playClick();
            setShowAdvanced(!showAdvanced);
          }}
          className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] transition-all flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-600" />
            <span>⚙️ Advanced Tuning (Blade Pitch & Size)</span>
          </span>
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvanced && (
          <div className="mt-3 p-4 bg-white rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fadeIn">
            {/* Pitch Angle Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-bold text-slate-800">
                <span>Blade Pitch Angle: <strong className="text-amber-600 font-black">{pitchAngle}°</strong></span>
                <span className="text-slate-500 font-medium">(Optimal: {selectedBladeDef.optimalPitch}°)</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={pitchAngle}
                onChange={(e) => onUpdatePitch(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                <span>0° (Flat / Brake)</span>
                <span>15° (High Power)</span>
                <span>45° (High Drag)</span>
              </div>
            </div>

            {/* Blade Length Scale Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-bold text-slate-800">
                <span>Blade Size: <strong className="text-amber-600 font-black">{Math.round(lengthScale * 100)}%</strong></span>
                <span className="text-slate-500 font-medium">
                  Mass ~ {Math.round(selectedBladeDef.massKg * lengthScale)}kg
                </span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.05"
                value={lengthScale}
                onChange={(e) => onUpdateLength(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                <span>60% (Compact)</span>
                <span>100% (Normal)</span>
                <span>140% (Giant)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
