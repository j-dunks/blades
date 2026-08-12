import React, { useEffect, useRef, useState } from 'react';
import { WindmillType, BladeSlot, PhysicsMetrics, BladeMaterial, WindmillPurpose } from '../types';
import { BLADE_TYPES, WINDMILL_TYPES } from '../data/windmillData';
import { soundEngine } from '../utils/audio';
import {
  Play,
  Square,
  Trash2,
  Plus,
  GripVertical,
  Check,
  Sparkles,
  Wind,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Target,
  Compass,
  Zap,
  Sliders,
  Wrench,
  RotateCcw,
  Wheat,
  Droplets,
  Settings,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Flame,
} from 'lucide-react';

interface WindmillCanvasProps {
  windmillType: WindmillType;
  onSelectWindmillType?: (type: WindmillType) => void;
  slots: BladeSlot[];
  physics: PhysicsMetrics;
  windSpeedKmH: number;
  onSetWindSpeed?: (speed: number) => void;
  showCenterOfMass: boolean;
  onToggleCenterOfMass?: () => void;
  showForces: boolean;
  onToggleForces?: () => void;
  showAirflow: boolean;
  onToggleAirflow?: () => void;
  isMuted: boolean;
  onToggleMute?: () => void;
  workCompleted: number; // cumulative work (kg, kWh, L, GJs)
  isSpinning: boolean;
  onToggleSpin: () => void;
  onAttachToSocket: (slotIndex: number, bladeTypeId: BladeMaterial) => void;
  onMoveBlade: (fromSlotIndex: number, toSlotIndex: number) => void;
  onRemoveFromSocket: (slotIndex: number) => void;
  onClearAllBlades: () => void;
  onAutoBalance?: () => void;
  selectedMaterial: BladeMaterial;
  onSelectMaterial: (mat: BladeMaterial) => void;
  onDropBlade?: (bladeTypeId: BladeMaterial) => void;
}

export const WindmillCanvas: React.FC<WindmillCanvasProps> = ({
  windmillType,
  onSelectWindmillType,
  slots,
  physics,
  windSpeedKmH,
  onSetWindSpeed,
  showCenterOfMass,
  onToggleCenterOfMass,
  showForces,
  onToggleForces,
  showAirflow,
  onToggleAirflow,
  isMuted,
  onToggleMute,
  workCompleted,
  isSpinning,
  onToggleSpin,
  onAttachToSocket,
  onMoveBlade,
  onRemoveFromSocket,
  onClearAllBlades,
  onAutoBalance,
  selectedMaterial,
  onSelectMaterial,
  onDropBlade,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [hoveredSocketIndex, setHoveredSocketIndex] = useState<number | null>(null);

  // In-Stage Overlay Controls Visibility States
  const [showInStageControls, setShowInStageControls] = useState(false);
  const [showBladeRackOnStage, setShowBladeRackOnStage] = useState(true);

  // Failure state for catastrophic unbalance
  const [failureState, setFailureState] = useState<{
    mode: 'FLYING_BLADES' | 'TOWER_CRASH' | 'ROCKET_LAUNCH';
    progress: number; // 0 to 1
    showModal: boolean;
  } | null>(null);

  const wobbleTimeRef = useRef<number>(0);

  // Animation state refs to avoid re-render stutter
  const angleRef = useRef<number>(0);
  const cloudOffsetRef = useRef<number>(0);
  const particleOffsetRef = useRef<number[]>([]);

  const activeBladeCount = slots.filter((s) => s.bladeTypeId !== null).length;

  // Whenever spinning stops, reset blade angle to 0 so slot 1 is directly at top socket 1
  useEffect(() => {
    if (!isSpinning) {
      angleRef.current = 0;
      wobbleTimeRef.current = 0;
    }
  }, [isSpinning]);

  useEffect(() => {
    // Initialize wind particles
    particleOffsetRef.current = Array.from({ length: 25 }, () => Math.random() * 800);
  }, []);

  // Handle catastrophic failure trigger condition
  useEffect(() => {
    if (!isSpinning || activeBladeCount === 0) {
      wobbleTimeRef.current = 0;
      return;
    }

    // Check for severe unbalance: balancePercentage < 60% or wobbleSeverity >= 0.45
    const isSeverelyUnbalanced = physics.balancePercentage < 60 || physics.wobbleSeverity >= 0.45;

    if (isSeverelyUnbalanced && !failureState) {
      const interval = setInterval(() => {
        wobbleTimeRef.current += 0.2;
        if (wobbleTimeRef.current >= 1.2) {
          // Trigger cartoon failure mode based on windmill type or random
          let mode: 'FLYING_BLADES' | 'TOWER_CRASH' | 'ROCKET_LAUNCH' = 'FLYING_BLADES';
          if (windmillType.id === 'grain') mode = 'TOWER_CRASH';
          else if (windmillType.id === 'scifi') mode = 'ROCKET_LAUNCH';
          else mode = Math.random() > 0.5 ? 'FLYING_BLADES' : 'TOWER_CRASH';

          soundEngine.playClick();
          setFailureState({ mode, progress: 0, showModal: false });
          clearInterval(interval);
        }
      }, 200);

      return () => clearInterval(interval);
    } else if (!isSeverelyUnbalanced) {
      wobbleTimeRef.current = 0;
    }
  }, [isSpinning, activeBladeCount, physics.balancePercentage, physics.wobbleSeverity, failureState, windmillType.id]);

  // Main Canvas Render Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (currentTime: number) => {
      const dt = Math.min((currentTime - lastTime) / 1000, 0.1); // cap dt at 100ms
      lastTime = currentTime;

      // Update failure animation progress
      if (failureState && failureState.progress < 1) {
        setFailureState((prev) => {
          if (!prev) return null;
          const nextProg = Math.min(1, prev.progress + dt * 0.9);
          if (nextProg >= 1 && !prev.showModal) {
            return { ...prev, progress: 1, showModal: true };
          }
          return { ...prev, progress: nextProg };
        });
      }

      // Update rotation angle based on RPM ONLY when isSpinning is ON and no failure
      if (isSpinning && (!failureState || failureState.progress < 0.3)) {
        angleRef.current = (angleRef.current + physics.calculatedRPM * 6 * dt) % 360;
      } else if (!isSpinning && !failureState) {
        angleRef.current = 0;
      }

      // Cloud & wind particles drift
      cloudOffsetRef.current = (cloudOffsetRef.current + windSpeedKmH * 15 * dt) % 2000;

      // Set canvas size dynamically for sharp retina rendering
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // 1. Render Environment Background
      renderBackground(ctx, width, height, windmillType, windSpeedKmH, cloudOffsetRef.current);

      // 2. Render Wind Streamlines (Airflow particles)
      if (showAirflow || windSpeedKmH > 5) {
        renderWindParticles(ctx, width, height, windSpeedKmH, cloudOffsetRef.current, particleOffsetRef.current);
      }

      // 3. Render Ground & Purpose-Specific Output Displays with Town Celebration Animations
      const isWin = isSpinning && activeBladeCount > 0 && physics.balancePercentage >= 80;
      renderGroundAndOutput(
        ctx,
        width,
        height,
        windmillType,
        physics,
        workCompleted,
        isSpinning,
        isWin,
        currentTime / 1000
      );

      // 4. Hub Coordinates & Tower Wobble Offset
      const hubX = width / 2;
      const hubY = height * 0.42;

      const wobbleRads = (angleRef.current * Math.PI) / 180;
      const wobbleDist = isSpinning && !failureState ? physics.wobbleSeverity * 20 : 0;
      const wobbleX = wobbleDist * Math.cos(wobbleRads * 2);
      const wobbleY = wobbleDist * Math.sin(wobbleRads * 2) * 0.6;

      // RENDER CANVAS WITH FAILURE OR NORMAL STATE
      if (failureState) {
        renderFailureAnimation(
          ctx,
          hubX,
          hubY,
          width,
          height,
          windmillType,
          slots,
          angleRef.current,
          physics,
          failureState.mode,
          failureState.progress
        );
      } else {
        // Standard Windmill Tower
        renderTower(ctx, hubX, hubY, width, height, windmillType, wobbleX, wobbleY, physics.structuralStrain);

        // Render Hub & Attached Blades
        ctx.save();
        ctx.translate(hubX + wobbleX, hubY + wobbleY);

        // Draw Rotor Blades
        renderBlades(ctx, slots, angleRef.current, physics);

        // Draw Central Hub Cap
        renderHubCap(ctx, windmillType, physics, activeBladeCount);

        // Physics Overlays (Center of Mass, Forces)
        if (showCenterOfMass && activeBladeCount > 0) {
          renderCenterOfMassOverlay(ctx, physics);
        }
        if (showForces && activeBladeCount > 0) {
          renderForceVectorsOverlay(ctx, physics, angleRef.current, windSpeedKmH);
        }

        ctx.restore();

        // Cartoon Wobble Visual Effects
        if (isSpinning && physics.wobbleSeverity > 0.25 && activeBladeCount > 0) {
          renderWobbleEffects(ctx, hubX + wobbleX, hubY + wobbleY, physics.wobbleSeverity);
        }
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [
    windmillType,
    slots,
    physics,
    windSpeedKmH,
    showCenterOfMass,
    showForces,
    showAirflow,
    workCompleted,
    activeBladeCount,
    isSpinning,
    failureState,
  ]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleGeneralCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const rawData = e.dataTransfer.getData('application/json');
    if (rawData) {
      try {
        const data = JSON.parse(rawData);
        if (data.type === 'NEW_BLADE' && data.bladeTypeId) {
          soundEngine.playClick();
          if (onDropBlade) onDropBlade(data.bladeTypeId);
          return;
        } else if (data.type === 'MOVE_SLOT') {
          soundEngine.playClick();
          onRemoveFromSocket(data.fromSlotIndex);
          return;
        }
      } catch (err) {
        // ignore
      }
    }

    const bladeTypeId = e.dataTransfer.getData('text/plain') as BladeMaterial;
    if (bladeTypeId && onDropBlade) {
      soundEngine.playClick();
      onDropBlade(bladeTypeId);
    }
  };

  const handleSocketDrop = (e: React.DragEvent, targetSlotIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    setHoveredSocketIndex(null);

    const rawData = e.dataTransfer.getData('application/json');
    if (rawData) {
      try {
        const data = JSON.parse(rawData);
        if (data.type === 'MOVE_SLOT') {
          soundEngine.playClick();
          onMoveBlade(data.fromSlotIndex, targetSlotIndex);
          return;
        } else if (data.type === 'NEW_BLADE' && data.bladeTypeId) {
          soundEngine.playClick();
          onAttachToSocket(targetSlotIndex, data.bladeTypeId);
          return;
        }
      } catch (err) {
        // ignore
      }
    }

    const mat = e.dataTransfer.getData('text/plain') as BladeMaterial;
    if (mat) {
      soundEngine.playClick();
      onAttachToSocket(targetSlotIndex, mat);
    }
  };

  const handleRebuild = () => {
    soundEngine.playClick();
    setFailureState(null);
    if (isSpinning) onToggleSpin(); // turn off spinning
  };

  const handleAutoBalanceClick = () => {
    soundEngine.playClick();
    setFailureState(null);
    if (onAutoBalance) onAutoBalance();
    if (isSpinning) onToggleSpin(); // turn off spinning for safety
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleGeneralCanvasDrop}
      className={`relative w-full h-full rounded-2xl overflow-hidden border-3 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] transition-all select-none ${
        isDragOver ? 'ring-4 ring-amber-400 border-amber-500 scale-[1.01]' : 'bg-[#e2e8f0]'
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block touch-none" />

      {/* 1. TOP MAIN CONTROL BANNER ON STAGE */}
      <div className="absolute top-2.5 sm:top-3 left-2 right-2 sm:left-4 sm:right-4 z-30 flex items-center justify-between gap-2">
        {/* Left Side: Power Switch & In-Stage Settings Button */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              if (failureState) setFailureState(null);
              onToggleSpin();
            }}
            className={`px-3 sm:px-4 py-2 rounded-xl border-2 border-slate-900 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-1.5 shadow-[2px_2px_0px_0px_#0f172a] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none shrink-0 ${
              !isSpinning
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-900 animate-pulse'
                : 'bg-rose-400 hover:bg-rose-300 text-slate-900'
            }`}
          >
            {!isSpinning ? (
              <>
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-900" />
                <span>SPIN! ▶</span>
              </>
            ) : (
              <>
                <Square className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-900" />
                <span>STOP ⏹</span>
              </>
            )}
          </button>

          {/* Toggle In-Stage Quick Settings Overlay */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowInStageControls((prev) => !prev);
            }}
            className={`px-2.5 py-2 rounded-xl border-2 border-slate-900 font-extrabold text-xs flex items-center gap-1 shadow-[2px_2px_0px_0px_#0f172a] transition-all cursor-pointer ${
              showInStageControls
                ? 'bg-amber-300 text-slate-900 ring-2 ring-slate-900'
                : 'bg-white hover:bg-slate-100 text-slate-800'
            }`}
            title="In-Stage Quick Settings (Wind Speed, Type, Overlays)"
          >
            <Sliders className="w-4 h-4 text-slate-900" />
            <span className="hidden md:inline font-black uppercase">Controls</span>
            {showInStageControls ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Quick Visibility Icon Toggles Bar */}
          <div className="hidden sm:flex items-center gap-1 bg-white/90 backdrop-blur-xs border-2 border-slate-900 rounded-xl p-1 shadow-[2px_2px_0px_0px_#0f172a]">
            {onToggleCenterOfMass && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleCenterOfMass();
                }}
                title={`Center of Mass Overlay (${showCenterOfMass ? 'ON' : 'OFF'})`}
                className={`p-1.5 rounded-lg font-bold text-xs transition-all ${
                  showCenterOfMass ? 'bg-amber-300 text-slate-900 border border-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Target className="w-4 h-4" />
              </button>
            )}

            {onToggleAirflow && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleAirflow();
                }}
                title={`Airflow Streamlines (${showAirflow ? 'ON' : 'OFF'})`}
                className={`p-1.5 rounded-lg font-bold text-xs transition-all ${
                  showAirflow ? 'bg-amber-300 text-slate-900 border border-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wind className="w-4 h-4" />
              </button>
            )}

            {onToggleForces && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleForces();
                }}
                title={`Force Vectors (${showForces ? 'ON' : 'OFF'})`}
                className={`p-1.5 rounded-lg font-bold text-xs transition-all ${
                  showForces ? 'bg-amber-300 text-slate-900 border border-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Compass className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowBladeRackOnStage((prev) => !prev);
              }}
              title={`Toggle Blade Rack Palette (${showBladeRackOnStage ? 'Visible' : 'Hidden'})`}
              className={`p-1.5 rounded-lg font-bold text-xs transition-all ${
                showBladeRackOnStage ? 'bg-amber-300 text-slate-900 border border-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {showBladeRackOnStage ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>

            {onToggleMute && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleMute();
                }}
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                className="p-1.5 rounded-lg font-bold text-xs text-slate-700 hover:text-slate-900 transition-all"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-slate-800" />}
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Quick Windmill Type Pill Buttons & Clear */}
        <div className="flex items-center gap-1.5">
          {onSelectWindmillType && (
            <div className="hidden lg:flex items-center gap-1 bg-white/90 backdrop-blur-xs border-2 border-slate-900 rounded-xl p-1 shadow-[2px_2px_0px_0px_#0f172a]">
              {WINDMILL_TYPES.map((type) => {
                const isActive = windmillType.id === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectWindmillType(type);
                    }}
                    className={`px-2 py-1 rounded-lg text-xs font-black transition-all flex items-center gap-1 ${
                      isActive
                        ? 'bg-amber-300 text-slate-900 border border-slate-900 shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>
                      {type.id === 'grain' ? '🌾' : type.id === 'electricity' ? '⚡' : type.id === 'water' ? '💧' : '🛸'}
                    </span>
                    <span className="capitalize">{type.id}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Auto-Balance Button */}
          {onAutoBalance && (
            <button
              type="button"
              onClick={handleAutoBalanceClick}
              title="Automatically distribute blades symmetrically across sockets!"
              className="px-2.5 py-2 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] font-extrabold text-xs flex items-center gap-1 transition-all cursor-pointer active:translate-y-0.5 active:shadow-none shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-900 fill-slate-900" />
              <span className="hidden md:inline uppercase">Auto-Balance</span>
            </button>
          )}

          {/* Clear All Blades Trash Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setFailureState(null);
              onClearAllBlades();
            }}
            title="Clear All Blades"
            className="p-2 rounded-xl bg-white hover:bg-rose-100 text-slate-900 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none flex items-center gap-1 shrink-0"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
          </button>
        </div>
      </div>

      {/* 2. IN-STAGE EXPANDABLE QUICK CONTROLS OVERLAY CARD (Accessible right on main window) */}
      {showInStageControls && (
        <div className="absolute top-14 left-2.5 sm:left-4 z-40 w-[92%] max-w-sm bg-[#fbfbfa] border-3 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] rounded-2xl p-3 sm:p-4 flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b-2 border-slate-200 pb-2">
            <span className="font-black text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-amber-600" />
              In-Stage Environment Controls
            </span>
            <button
              type="button"
              onClick={() => setShowInStageControls(false)}
              className="text-xs font-black text-slate-500 hover:text-slate-900 px-1.5 py-0.5 rounded-md hover:bg-slate-200"
            >
              ✕
            </button>
          </div>

          {/* Windmill Type Selector */}
          {onSelectWindmillType && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold uppercase text-slate-700">Windmill Type:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {WINDMILL_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectWindmillType(type);
                    }}
                    className={`p-2 rounded-xl border-2 border-slate-900 text-left text-xs font-black flex items-center gap-1.5 transition-all ${
                      windmillType.id === type.id
                        ? 'bg-amber-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                        : 'bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span>
                      {type.id === 'grain' ? '🌾' : type.id === 'electricity' ? '⚡' : type.id === 'water' ? '💧' : '🛸'}
                    </span>
                    <span className="truncate">{type.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Wind Speed Slider & Presets */}
          {onSetWindSpeed && (
            <div className="flex flex-col gap-1.5 bg-white border-2 border-slate-900 rounded-xl p-2.5 shadow-[2px_2px_0px_0px_#0f172a]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 uppercase flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-sky-600" /> Wind Speed:
                </span>
                <span className="text-xs font-black text-amber-600 bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-400">
                  {windSpeedKmH} km/h
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={windSpeedKmH}
                onChange={(e) => onSetWindSpeed(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />

              <div className="grid grid-cols-4 gap-1 mt-1">
                {[
                  { label: 'Calm', speed: 10, icon: '🍃' },
                  { label: 'Breeze', speed: 35, icon: '💨' },
                  { label: 'Strong', speed: 60, icon: '🌬️' },
                  { label: 'Storm', speed: 90, icon: '🌪️' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSetWindSpeed(preset.speed);
                    }}
                    className={`p-1 rounded-lg text-[10px] font-black border border-slate-900 flex flex-col items-center transition-all ${
                      windSpeedKmH === preset.speed ? 'bg-amber-300 text-slate-900' : 'bg-slate-50 hover:bg-amber-100'
                    }`}
                  >
                    <span>{preset.icon}</span>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. INTERACTIVE 12 HUB SOCKET OVERLAYS (Visible when OFF or when dragging over stage) */}
      {(!isSpinning || isDragOver) && !failureState && (
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            left: '50%',
            top: '42%',
            transform: 'translate(-50%, -50%)',
            width: '230px',
            height: '230px',
          }}
        >
          {slots.map((slot) => {
            // Radius r=78px around hub center (115px, 115px)
            const rad = ((slot.angleDeg - 90) * Math.PI) / 180;
            const left = 115 + Math.cos(rad) * 78;
            const top = 115 + Math.sin(rad) * 78;
            const isHovered = hoveredSocketIndex === slot.slotIndex;

            const bladeDef = slot.bladeTypeId
              ? BLADE_TYPES.find((b) => b.id === slot.bladeTypeId)
              : null;

            return (
              <div
                key={slot.slotIndex}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setHoveredSocketIndex(slot.slotIndex);
                }}
                onDragLeave={() => setHoveredSocketIndex(null)}
                onDrop={(e) => handleSocketDrop(e, slot.slotIndex)}
                className="absolute pointer-events-auto"
                style={{
                  left: `${left}px`,
                  top: `${top}px`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {bladeDef ? (
                  /* Attached Blade Badge - Draggable to move! */
                  <button
                    type="button"
                    draggable={true}
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/json',
                        JSON.stringify({ type: 'MOVE_SLOT', fromSlotIndex: slot.slotIndex })
                      );
                      e.dataTransfer.setData('text/plain', slot.bladeTypeId || '');
                    }}
                    onClick={() => {
                      soundEngine.playClick();
                      onRemoveFromSocket(slot.slotIndex);
                    }}
                    title={`Socket #${slot.slotIndex + 1}: ${bladeDef.name} (Drag to move to another socket, or click to remove!)`}
                    className={`w-9 h-9 rounded-full border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex items-center justify-center cursor-grab active:cursor-grabbing transition-all ${
                      isHovered ? 'scale-125 ring-4 ring-amber-400' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: bladeDef.colorPrimary }}
                  >
                    <span className="text-xs font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                      {slot.slotIndex + 1}
                    </span>
                  </button>
                ) : (
                  /* Empty Socket Target - Click to attach or drop blade here! */
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onAttachToSocket(slot.slotIndex, selectedMaterial);
                    }}
                    title={`Socket #${slot.slotIndex + 1}: Empty (Drop a blade here or click to attach ${selectedMaterial})`}
                    className={`w-8 h-8 rounded-full border-2 border-dashed border-slate-900 bg-white/90 hover:bg-amber-200 shadow-[1px_1px_0px_0px_#0f172a] flex items-center justify-center transition-all cursor-pointer ${
                      isHovered
                        ? 'bg-amber-300 ring-4 ring-amber-400 scale-125 border-solid'
                        : 'hover:scale-110'
                    }`}
                  >
                    <span className="text-[11px] font-black text-slate-800">
                      {slot.slotIndex + 1}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. BALANCE ZONE CALLOUT BANNERS ON STAGE */}
      {/* A) GREEN WINNER ZONE (80%+ Balance) — TOWN CELEBRATION! NO TRY AGAIN MESSAGES! */}
      {isSpinning && !failureState && activeBladeCount > 0 && physics.balancePercentage >= 80 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg">
          <div className="bg-emerald-400 border-3 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] rounded-2xl p-2.5 flex items-center gap-2.5 animate-bounce">
            <div className="w-9 h-9 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center text-xl shrink-0">
              🎉
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wide">
                🎉 PERFECT BALANCE! WINNER! (Balance: {physics.balancePercentage}%)
              </span>
              <span className="text-[11px] font-bold text-slate-900 leading-tight">
                Center of mass is in the Green Target! The windmill is running smoothly and integrated into the town!
              </span>
            </div>
          </div>
        </div>
      )}

      {/* B) YELLOW CAUTION ZONE (60% to 79% Balance) — SOMEWHAT STABLE, TIPS TO IMPROVE */}
      {isSpinning && !failureState && activeBladeCount > 0 && physics.balancePercentage >= 60 && physics.balancePercentage < 80 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg">
          <div className="bg-amber-300 border-3 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] rounded-2xl p-2.5 flex items-center gap-2.5 animate-pulse">
            <AlertTriangle className="w-6 h-6 text-slate-900 shrink-0" />
            <div className="flex flex-col text-left">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wide">
                ⚠️ SOMEWHAT STABLE — YELLOW ZONE (Balance: {physics.balancePercentage}%)
              </span>
              <span className="text-[11px] font-bold text-slate-800 leading-tight">
                Center of mass is offset by {physics.centerOfMassX.toFixed(1)}cm in the Yellow Ring. Place matching blade weights on opposite sockets to land in the Green Target!
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. CATASTROPHIC FAILURE COMIC MODAL OVERLAY */}
      {failureState && failureState.showModal && (
        <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#fbfbfa] border-4 border-slate-900 shadow-[6px_6px_0px_0px_#0f172a] rounded-3xl p-5 max-w-md w-full flex flex-col items-center text-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-rose-500 border-3 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center text-3xl animate-pulse">
              💥
            </div>

            <div className="flex flex-col">
              <span className="text-xl font-black text-slate-900 uppercase tracking-wide">
                KABOOM! CATASTROPHIC FAILURE!
              </span>
              <span className="text-xs font-black text-rose-600 uppercase mt-0.5">
                Balance Score: {physics.balancePercentage}% (Severely Unbalanced!)
              </span>
            </div>

            <p className="text-xs font-bold text-slate-700 leading-relaxed bg-amber-50 p-3 rounded-2xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]">
              The violent centrifugal force offset ({physics.unbalanceMagnitude} kg·cm) caused severe vibration strain!
              {failureState.mode === 'FLYING_BLADES' && ' The blades popped off the hub and flew into the sky!'}
              {failureState.mode === 'TOWER_CRASH' && ' The tower shook until it crashed to the ground!'}
              {failureState.mode === 'ROCKET_LAUNCH' && ' The anti-gravity core blasted into orbit!'}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full mt-1">
              <button
                type="button"
                onClick={handleRebuild}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-900 border-3 border-slate-900 font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_0px_#0f172a] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-4 h-4" />
                <span>🛠️ Rebuild &amp; Balance</span>
              </button>

              {onAutoBalance && (
                <button
                  type="button"
                  onClick={handleAutoBalanceClick}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 border-3 border-slate-900 font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_0px_#0f172a] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>✨ Auto-Balance</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. BOTTOM ON-STAGE BLADE RACK PALETTE: Drag & Drop directly onto sockets */}
      {showBladeRackOnStage && !failureState && (
        <div className="absolute bottom-2 left-2 right-2 z-30">
          <div className="bg-[#fbfbfa] border-3 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] rounded-2xl p-2 sm:p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Blade Palette — Drag onto Windmill Sockets (or tap to attach):
              </span>
              <span className="text-[10px] font-extrabold text-slate-600 hidden md:inline">
                Move placed blades between sockets to balance weight!
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              {BLADE_TYPES.map((blade) => {
                const isSelected = selectedMaterial === blade.id;
                return (
                  <div
                    key={blade.id}
                    draggable={true}
                    onDragStart={(e) => {
                      soundEngine.playClick();
                      onSelectMaterial(blade.id);
                      e.dataTransfer.setData(
                        'application/json',
                        JSON.stringify({ type: 'NEW_BLADE', bladeTypeId: blade.id })
                      );
                      e.dataTransfer.setData('text/plain', blade.id);
                    }}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectMaterial(blade.id);
                      if (onDropBlade) onDropBlade(blade.id);
                    }}
                    className={`p-1.5 sm:p-2 rounded-xl border-2 border-slate-900 flex items-center justify-between gap-1 transition-all cursor-grab active:cursor-grabbing select-none ${
                      isSelected
                        ? 'bg-amber-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a] scale-[1.02]'
                        : 'bg-white text-slate-800 hover:bg-slate-100 shadow-[1px_1px_0px_0px_#0f172a]'
                    }`}
                    title={`Drag ${blade.name} onto any socket above! (${blade.massKg}kg)`}
                  >
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      <div
                        className="w-3.5 h-3.5 rounded-full border border-slate-900 shrink-0"
                        style={{ backgroundColor: blade.colorPrimary }}
                      />
                      <div className="flex flex-col truncate">
                        <span className="font-black text-xs truncate leading-none">
                          {blade.name}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 leading-none mt-0.5">
                          {blade.massKg}kg
                        </span>
                      </div>
                    </div>

                    <GripVertical className="w-4 h-4 text-slate-600 shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Dragging over overlay indicator */}
      {isDragOver && (
        <div className="absolute inset-0 bg-amber-400/20 backdrop-blur-[1px] border-4 border-dashed border-amber-500 flex flex-col items-center justify-center p-4 pointer-events-none z-20 animate-pulse">
          <div className="bg-slate-900 text-amber-300 font-extrabold text-sm px-4 py-2 rounded-xl border-2 border-amber-300 shadow-[3px_3px_0px_0px_#f59e0b] uppercase tracking-wider flex items-center gap-2">
            <span>🎯 Release Blade onto a Hub Socket to Attach!</span>
          </div>
        </div>
      )}

      {/* Empty Hub Callout Overlay Badge when 0 blades exist */}
      {activeBladeCount === 0 && !isDragOver && !failureState && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-amber-300 text-slate-900 font-black text-xs sm:text-sm px-3.5 py-1.5 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] animate-bounce flex items-center gap-1.5">
            <span>✨ Drag Blades from Palette Below Onto Hub Sockets!</span>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Helper Canvas Drawing Functions ---

function renderBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  type: WindmillType,
  windSpeed: number,
  cloudOffset: number
) {
  // Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (type.id === 'grain') {
    skyGrad.addColorStop(0, '#7DD3FC');
    skyGrad.addColorStop(0.6, '#BAE6FD');
    skyGrad.addColorStop(1, '#FEF08A');
  } else if (type.id === 'electricity') {
    skyGrad.addColorStop(0, '#38BDF8');
    skyGrad.addColorStop(0.6, '#93C5FD');
    skyGrad.addColorStop(1, '#DCFCE7');
  } else if (type.id === 'water') {
    skyGrad.addColorStop(0, '#60A5FA');
    skyGrad.addColorStop(0.6, '#A5F3FC');
    skyGrad.addColorStop(1, '#FEF3C7');
  } else {
    // Sci-fi
    skyGrad.addColorStop(0, '#0F172A');
    skyGrad.addColorStop(0.6, '#1E1B4B');
    skyGrad.addColorStop(1, '#312E81');
  }

  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft Drifting Clouds
  ctx.fillStyle = type.id === 'scifi' ? 'rgba(168, 85, 247, 0.15)' : 'rgba(255, 255, 255, 0.65)';
  const cloudPositions = [
    { x: (100 - cloudOffset * 0.3) % (w + 200) - 100, y: h * 0.12, r: 35 },
    { x: (400 - cloudOffset * 0.4) % (w + 200) - 100, y: h * 0.18, r: 48 },
    { x: (700 - cloudOffset * 0.25) % (w + 200) - 100, y: h * 0.08, r: 30 },
  ];

  cloudPositions.forEach((c) => {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.arc(c.x + c.r * 0.6, c.y - c.r * 0.2, c.r * 0.8, 0, Math.PI * 2);
    ctx.arc(c.x + c.r * 1.2, c.y, c.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function renderWindParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  windSpeed: number,
  cloudOffset: number,
  particles: number[]
) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';

  particles.forEach((pY, idx) => {
    const xPos = ((idx * 45 + cloudOffset * 1.2) % (w + 100)) - 50;
    const yPos = (pY % (h * 0.7)) + 20;

    ctx.beginPath();
    ctx.moveTo(xPos, yPos);
    ctx.lineTo(xPos + Math.min(80, windSpeed * 1.2), yPos);
    ctx.stroke();
  });
}

function renderGroundAndOutput(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  type: WindmillType,
  physics: PhysicsMetrics,
  workCompleted: number,
  isSpinning: boolean,
  isWin: boolean,
  animTime: number
) {
  const groundY = h * 0.78;

  // Ground Hill Gradient
  const groundGrad = ctx.createLinearGradient(0, groundY, 0, h);
  if (type.id === 'grain') {
    groundGrad.addColorStop(0, '#EAB308'); // Wheat field gold
    groundGrad.addColorStop(1, '#CA8A04');
  } else if (type.id === 'electricity') {
    groundGrad.addColorStop(0, '#22C55E'); // Fresh green grass
    groundGrad.addColorStop(1, '#15803D');
  } else if (type.id === 'water') {
    groundGrad.addColorStop(0, '#84CC16'); // Meadow
    groundGrad.addColorStop(1, '#4D7C0F');
  } else {
    groundGrad.addColorStop(0, '#1E293B'); // Sci-fi metal platform
    groundGrad.addColorStop(1, '#0F172A');
  }

  // Draw smooth rolling hills
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 15);
  ctx.quadraticCurveTo(w * 0.25, groundY - 20, w * 0.5, groundY + 10);
  ctx.quadraticCurveTo(w * 0.75, groundY + 30, w, groundY);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Draw Specific Output Mechanics & Town Integration
  if (type.id === 'grain') {
    // Flour bags output stack near mill door
    const bagCount = Math.min(10, Math.floor(workCompleted / 10) + (isWin ? 3 : 0));
    for (let i = 0; i < bagCount; i++) {
      const bx = w * 0.35 - (i % 5) * 16;
      const by = groundY - 4 + Math.floor(i / 5) * 10;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(bx, by - 12, 14, 12, 3);
      ctx.fill();
    }

    // CELEBRATION FOR GRAIN MILL: People carrying bags of flour out of the mill!
    if (isWin && isSpinning) {
      const startX = w * 0.42; // Mill doorway
      const count = 3;
      for (let p = 0; p < count; p++) {
        const offsetP = (animTime * 35 + p * 50) % 180;
        const px = startX + offsetP;
        const py = groundY - 6;

        ctx.save();
        ctx.translate(px, py);

        // Person legs stepping
        const legAngle = Math.sin(animTime * 12 + p) * 0.3;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-4 + legAngle * 8, 12);
        ctx.moveTo(0, 0); ctx.lineTo(4 - legAngle * 8, 12);
        ctx.stroke();

        // Person body
        ctx.fillStyle = p === 0 ? '#EF4444' : p === 1 ? '#3B82F6' : '#10B981';
        ctx.fillRect(-5, -14, 10, 14);

        // Person head
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(0, -18, 5, 0, Math.PI * 2);
        ctx.fill();

        // Chef / Baker Hat
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-4, -26, 8, 8);

        // Sack of Flour carried on shoulder!
        ctx.fillStyle = '#FEF08A';
        ctx.strokeStyle = '#CA8A04';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(3, -22, 12, 12, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#78350F';
        ctx.font = 'bold 7px sans-serif';
        ctx.fillText('FLOUR', 4, -14);

        ctx.restore();
      }

      // Town banner sign
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('🍞 Fresh Flour For The Town! 🌾', w * 0.58, groundY + 25);
    }
  } else if (type.id === 'electricity') {
    const townX = w * 0.72;
    const townY = groundY - 10;

    // Power lines
    ctx.strokeStyle = isWin ? '#38BDF8' : '#64748B';
    ctx.lineWidth = isWin ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, groundY - 80);
    ctx.lineTo(townX, townY - 30);
    ctx.stroke();

    // Electrical sparks along power line when winning!
    if (isWin && isSpinning) {
      const sparkPos = (animTime * 120) % Math.max(10, townX - w / 2);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(w / 2 + sparkPos, groundY - 80 + (sparkPos / (townX - w / 2)) * 50, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Town buildings
    ctx.fillStyle = '#334155';
    ctx.fillRect(townX - 25, townY - 30, 20, 30);
    ctx.fillRect(townX, townY - 45, 25, 45);
    ctx.fillRect(townX + 28, townY - 25, 18, 25);

    // Glowing Windows when winning!
    if (isWin) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(townX - 21, townY - 25, 5, 6);
      ctx.fillRect(townX - 12, townY - 25, 5, 6);
      ctx.fillRect(townX + 4, townY - 40, 6, 7);
      ctx.fillRect(townX + 14, townY - 40, 6, 7);
      ctx.fillRect(townX + 4, townY - 25, 6, 7);
      ctx.fillRect(townX + 14, townY - 25, 6, 7);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('⚡ Town Grid 100% Powered! 💡', townX - 45, groundY + 25);
    }
  } else if (type.id === 'water') {
    const troughX = w * 0.28;
    const troughY = groundY;

    ctx.fillStyle = '#78350F';
    ctx.fillRect(troughX - 40, troughY - 15, 75, 20);

    const waterFillHeight = Math.min(16, (workCompleted / 500) * 16 + (isWin ? 6 : 0));
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(troughX - 38, troughY - 13 + (16 - waterFillHeight), 71, waterFillHeight);

    if (isWin && isSpinning) {
      // Cute Cow drinking at trough!
      ctx.save();
      ctx.translate(troughX - 55, troughY - 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-12, -10, 24, 16);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-8, -8, 6, 6);
      ctx.fillRect(2, -4, 8, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(14, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('💧 Fresh Water Flowing For Livestock! 🐄', troughX - 50, groundY + 25);
    }
  } else {
    // Sci-fi platform
    const cellX = w * 0.75;
    const cellY = groundY - 40;

    ctx.strokeStyle = isWin ? '#A855F7' : '#38BDF8';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(cellX - 20, cellY, 40, 50);
    ctx.strokeRect(cellX - 20, cellY, 40, 50);

    const fillRatio = Math.min(1.0, workCompleted / 1000 + (isWin ? 0.3 : 0));
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(cellX - 18, cellY + 48 - fillRatio * 46, 36, fillRatio * 46);

    if (isWin && isSpinning) {
      // Floating Drone
      const droneY = cellY - 25 + Math.sin(animTime * 4) * 8;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(cellX, droneY, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Drone light beam
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.moveTo(cellX - 6, droneY + 4);
      ctx.lineTo(cellX + 6, droneY + 4);
      ctx.lineTo(cellX + 16, cellY);
      ctx.lineTo(cellX - 16, cellY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('🛸 Quantum Energy Cell Active! 🔮', cellX - 80, groundY + 25);
    }
  }

  // Floating Confetti Overlay during Win!
  if (isWin && isSpinning) {
    const confettiColors = ['#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'];
    for (let i = 0; i < 22; i++) {
      const cx = (i * 53 + animTime * 70) % w;
      const cy = (i * 37 + animTime * 45) % (h * 0.72);
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.beginPath();
      ctx.rect(cx, cy, 5, 5);
      ctx.fill();
    }
  }
}

function renderTower(
  ctx: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  w: number,
  h: number,
  type: WindmillType,
  wobbleX: number,
  wobbleY: number,
  strain: number
) {
  const groundY = h * 0.78;
  const towerTopX = hubX + wobbleX;
  const towerTopY = hubY + wobbleY;

  ctx.save();

  if (type.id === 'grain') {
    ctx.fillStyle = type.towerColor;
    ctx.beginPath();
    ctx.moveTo(towerTopX - 22, towerTopY + 10);
    ctx.lineTo(towerTopX + 22, towerTopY + 10);
    ctx.lineTo(hubX + 48, groundY + 10);
    ctx.lineTo(hubX - 48, groundY + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(towerTopX, towerTopY + 5, 26, Math.PI, 0);
    ctx.fill();
  } else if (type.id === 'electricity') {
    const grad = ctx.createLinearGradient(hubX - 20, 0, hubX + 20, 0);
    grad.addColorStop(0, '#CBD5E1');
    grad.addColorStop(0.5, '#F8FAFC');
    grad.addColorStop(1, '#64748B');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(towerTopX - 12, towerTopY + 8);
    ctx.lineTo(towerTopX + 12, towerTopY + 8);
    ctx.lineTo(hubX + 22, groundY + 10);
    ctx.lineTo(hubX - 22, groundY + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(towerTopX - 28, towerTopY - 14, 42, 28, 8);
    ctx.fill();
  } else if (type.id === 'water') {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(towerTopX - 10, towerTopY + 10);
    ctx.lineTo(hubX - 32, groundY + 10);
    ctx.moveTo(towerTopX + 10, towerTopY + 10);
    ctx.lineTo(hubX + 32, groundY + 10);
    ctx.stroke();

    for (let y = towerTopY + 25; y < groundY; y += 30) {
      ctx.beginPath();
      ctx.moveTo(hubX - 20, y);
      ctx.lineTo(hubX + 20, y + 15);
      ctx.moveTo(hubX + 20, y);
      ctx.lineTo(hubX - 20, y + 15);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(towerTopX - 16, towerTopY + 10);
    ctx.lineTo(towerTopX + 16, towerTopY + 10);
    ctx.lineTo(hubX + 28, groundY + 10);
    ctx.lineTo(hubX - 28, groundY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function renderBlades(
  ctx: CanvasRenderingContext2D,
  slots: BladeSlot[],
  rotationAngle: number,
  physics: PhysicsMetrics
) {
  slots.forEach((slot) => {
    if (!slot.bladeTypeId) return;

    const bladeDef = BLADE_TYPES.find((b) => b.id === slot.bladeTypeId);
    if (!bladeDef) return;

    ctx.save();

    // -90deg offset so slot 0 (angleDeg 0) points straight UP to 12 o'clock behind socket #1
    const totalAngleDeg = slot.angleDeg - 90 + rotationAngle;
    ctx.rotate((totalAngleDeg * Math.PI) / 180);

    const startR = 18;
    const bladeLength = 110 * slot.lengthScale;
    const pitchScaleY = Math.cos((slot.pitchAngle * Math.PI) / 180);

    ctx.scale(1, Math.max(0.2, pitchScaleY));

    if (bladeDef.id === 'wood') {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.fillRect(startR, -3, bladeLength, 6);

      ctx.fillStyle = bladeDef.colorSecondary;
      ctx.beginPath();
      ctx.roundRect(startR + 15, -16, bladeLength - 20, 24, 2);
      ctx.fill();
    } else if (bladeDef.id === 'carbon') {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.beginPath();
      ctx.moveTo(startR, -4);
      ctx.lineTo(startR + bladeLength, -12);
      ctx.quadraticCurveTo(startR + bladeLength + 10, -4, startR + bladeLength, 2);
      ctx.lineTo(startR, 5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = bladeDef.colorSecondary;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (bladeDef.id === 'steel') {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.beginPath();
      ctx.roundRect(startR + 10, -18, bladeLength - 10, 32, 4);
      ctx.fill();
    } else if (bladeDef.id === 'rainbow') {
      const grad = ctx.createLinearGradient(startR, 0, startR + bladeLength, 0);
      grad.addColorStop(0, '#EF4444');
      grad.addColorStop(0.25, '#F59E0B');
      grad.addColorStop(0.5, '#10B981');
      grad.addColorStop(0.75, '#3B82F6');
      grad.addColorStop(1, '#8B5CF6');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(startR + bladeLength / 2, -2, bladeLength / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (bladeDef.id === 'bamboo') {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.beginPath();
      ctx.moveTo(startR, 0);
      ctx.quadraticCurveTo(startR + bladeLength / 2, -22, startR + bladeLength, 0);
      ctx.quadraticCurveTo(startR + bladeLength / 2, 14, startR, 0);
      ctx.fill();
    } else if (bladeDef.id === 'feather') {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.beginPath();
      ctx.moveTo(startR, 0);
      ctx.quadraticCurveTo(startR + bladeLength * 0.4, -18, startR + bladeLength, -2);
      ctx.quadraticCurveTo(startR + bladeLength * 0.6, 12, startR, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = bladeDef.colorPrimary;
      ctx.beginPath();
      ctx.moveTo(startR, -2);
      ctx.quadraticCurveTo(startR + bladeLength * 0.7, -28, startR + bladeLength, -15);
      ctx.quadraticCurveTo(startR + bladeLength * 0.5, 8, startR, 4);
      ctx.fill();
    }

    ctx.restore();
  });
}

function renderHubCap(
  ctx: CanvasRenderingContext2D,
  type: WindmillType,
  physics: PhysicsMetrics,
  activeBladeCount: number
) {
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fillStyle = type.id === 'scifi' ? '#0284C7' : '#1e293b';
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = '#f8fafc';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const rx = 18 * Math.cos(a);
    const ry = 18 * Math.sin(a);
    ctx.beginPath();
    ctx.arc(rx, ry, activeBladeCount === 0 ? 3 : 2, 0, Math.PI * 2);
    ctx.fillStyle = activeBladeCount === 0 ? '#f59e0b' : '#cbd5e1';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = activeBladeCount === 0 ? '#fbbf24' : physics.wobbleSeverity > 0.3 ? '#ef4444' : '#10b981';
  ctx.fill();
}

function renderCenterOfMassOverlay(ctx: CanvasRenderingContext2D, physics: PhysicsMetrics) {
  const cmX = physics.centerOfMassX;
  const cmY = physics.centerOfMassY;

  ctx.save();

  // 1. Draw Target Bullseye Rings centered at Rotor Hub (0, 0)
  // A) Inner Green Winner Target (Radius = 18px)
  ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 9px sans-serif';
  ctx.fillText('GREEN WIN', -22, -22);

  // B) Surrounding Yellow Caution Ring (Radius = 42px)
  ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#A16207';
  ctx.font = 'bold 9px sans-serif';
  ctx.fillText('YELLOW CAUTION', -38, -46);

  // C) Outer Red Danger Line (Radius = 65px)
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 65, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 2. Center of Mass Crosshair Marker at (pxX, pxY)
  // Scale: 1 cm offset = 2.2 px
  const pxX = cmX * 2.2;
  const pxY = cmY * 2.2;

  ctx.translate(pxX, pxY);

  const isWinZone = physics.balancePercentage >= 80;
  const isYellowZone = physics.balancePercentage >= 60 && !isWinZone;
  const zoneColor = isWinZone ? '#22C55E' : isYellowZone ? '#EAB308' : '#EF4444';

  ctx.strokeStyle = zoneColor;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
  ctx.moveTo(0, -12); ctx.lineTo(0, 12);
  ctx.stroke();

  ctx.fillStyle = zoneColor;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 10px sans-serif';
  const label = isWinZone ? 'CoM [GREEN WIN]' : isYellowZone ? 'CoM [YELLOW CAUTION]' : 'CoM [RED FAIL]';
  ctx.fillText(label, 12, -6);

  ctx.restore();
}

function renderForceVectorsOverlay(
  ctx: CanvasRenderingContext2D,
  physics: PhysicsMetrics,
  rotationAngle: number,
  windSpeed: number
) {
  ctx.save();

  if (physics.calculatedRPM > 0) {
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 45, 0, Math.PI * 0.7);
    ctx.stroke();
  }

  if (physics.unbalanceMagnitude > 5) {
    const angleRad = (rotationAngle * Math.PI) / 180;
    const arrowLen = Math.min(80, physics.unbalanceMagnitude * 0.15 + 25);
    const fx = arrowLen * Math.cos(angleRad);
    const fy = arrowLen * Math.sin(angleRad);

    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('Centrifugal Force!', fx + 5, fy);
  }

  ctx.restore();
}

function renderWobbleEffects(
  ctx: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  wobbleSeverity: number
) {
  ctx.save();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;

  const arcRadius = 55;
  const time = Date.now() * 0.02;

  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI * 0.5 + time;
    const ox = hubX + (arcRadius + Math.sin(time + i) * 6) * Math.cos(angle);
    const oy = hubY + (arcRadius + Math.sin(time + i) * 6) * Math.sin(angle);

    ctx.beginPath();
    ctx.arc(ox, oy, 8 + wobbleSeverity * 10, 0, Math.PI * 0.6);
    ctx.stroke();
  }

  if (wobbleSeverity > 0.6) {
    ctx.fillStyle = '#EF4444';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('⚠️ UNBALANCED WOBBLE!', hubX - 85, hubY - 70);
  }

  ctx.restore();
}

// CARTOON CATASTROPHIC FAILURE ANIMATIONS
function renderFailureAnimation(
  ctx: CanvasRenderingContext2D,
  hubX: number,
  hubY: number,
  w: number,
  h: number,
  type: WindmillType,
  slots: BladeSlot[],
  rotationAngle: number,
  physics: PhysicsMetrics,
  mode: 'FLYING_BLADES' | 'TOWER_CRASH' | 'ROCKET_LAUNCH',
  progress: number
) {
  const groundY = h * 0.78;

  if (mode === 'TOWER_CRASH') {
    // Tower tilts over and crashes into the grass
    const tiltAngleRads = progress * 1.3; // tilts up to ~75 degrees

    ctx.save();
    ctx.translate(hubX, groundY);
    ctx.rotate(tiltAngleRads);
    ctx.translate(-hubX, -groundY);

    // Draw falling tower & hub
    renderTower(ctx, hubX, hubY, w, h, type, 0, 0, 100);

    ctx.save();
    ctx.translate(hubX, hubY);
    renderBlades(ctx, slots, rotationAngle + progress * 720, physics);
    renderHubCap(ctx, type, physics, 1);
    ctx.restore();

    ctx.restore();

    // Dust Cloud at ground impact
    if (progress > 0.4) {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.4)';
      for (let i = 0; i < 8; i++) {
        const cloudX = hubX + 80 + i * 25 * progress;
        const cloudY = groundY - 10 + Math.sin(i) * 15;
        ctx.beginPath();
        ctx.arc(cloudX, cloudY, 15 + i * 3 * progress, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#EF4444';
      ctx.font = '900 32px sans-serif';
      ctx.fillText('💥 KABOOM!', hubX + 60, groundY - 60);
    }
  } else if (mode === 'ROCKET_LAUNCH') {
    // Hub turns into a rocket/helicopter and launches off top into space
    const launchOffsetY = progress * progress * 600; // accelerates upwards offscreen

    // Tower remains standing on ground
    renderTower(ctx, hubX, hubY, w, h, type, 0, 0, 100);

    ctx.save();
    ctx.translate(hubX, hubY - launchOffsetY);

    // Rocket Thrust Flames underneath hub
    if (progress < 0.95) {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-15, 20);
      ctx.lineTo(0, 20 + 40 * (1 + Math.sin(Date.now() * 0.05)));
      ctx.lineTo(15, 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(0, 20 + 25 * (1 + Math.sin(Date.now() * 0.05)));
      ctx.lineTo(8, 20);
      ctx.closePath();
      ctx.fill();
    }

    // Fast spinning blades as propeller
    renderBlades(ctx, slots, rotationAngle + progress * 1440, physics);
    renderHubCap(ctx, type, physics, 1);

    ctx.restore();

    if (progress > 0.2) {
      ctx.fillStyle = '#38BDF8';
      ctx.font = '900 28px sans-serif';
      ctx.fillText('🚀 TO THE MOON!', hubX - 80, hubY - launchOffsetY + 80);
    }
  } else {
    // FLYING_BLADES: Blades detach and pop off in random parabolic trajectories
    renderTower(ctx, hubX, hubY, w, h, type, 0, 0, 100);

    // Empty Hub
    ctx.save();
    ctx.translate(hubX, hubY);
    renderHubCap(ctx, type, physics, 0);

    // Flying blades
    slots.forEach((slot, idx) => {
      if (!slot.bladeTypeId) return;

      const angleRad = ((slot.angleDeg - 90 + rotationAngle) * Math.PI) / 180;
      const dist = progress * 320;
      const bx = dist * Math.cos(angleRad);
      const gravityDrop = 0.5 * 400 * progress * progress;
      const by = dist * Math.sin(angleRad) + gravityDrop;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(angleRad + progress * 15 * (idx + 1));

      const singleSlot = [{ ...slot, angleDeg: 90 }];
      renderBlades(ctx, singleSlot, 0, physics);
      ctx.restore();
    });

    ctx.restore();

    ctx.fillStyle = '#EF4444';
    ctx.font = '900 30px sans-serif';
    ctx.fillText('💥 BLADES FLEW OFF!', hubX - 120, hubY - 80);
  }
}
