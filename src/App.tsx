/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { WindmillPurpose, BladeSlot, BladeMaterial, Quest } from './types';
import { WINDMILL_TYPES, INITIAL_QUESTS, BLADE_TYPES } from './data/windmillData';
import { calculatePhysics } from './utils/physics';
import { soundEngine } from './utils/audio';

import { HeaderNavbar } from './components/HeaderNavbar';
import { WindmillCanvas } from './components/WindmillCanvas';
import { BladeStudio } from './components/BladeStudio';
import { WindAndEnvironmentControls } from './components/WindAndEnvironmentControls';
import { PhysicsDashboard } from './components/PhysicsDashboard';
import { QuestsPanel } from './components/QuestsPanel';
import { EducationalInspectorModal } from './components/EducationalInspectorModal';

export default function App() {
  const [currentPurpose, setCurrentPurpose] = useState<WindmillPurpose>('electricity');
  const [selectedMaterial, setSelectedMaterial] = useState<BladeMaterial>('carbon');
  const [pitchAngle, setPitchAngle] = useState<number>(15);
  const [lengthScale, setLengthScale] = useState<number>(1.0);
  const [windSpeedKmH, setWindSpeedKmH] = useState<number>(35);

  // Overlays
  const [showCenterOfMass, setShowCenterOfMass] = useState<boolean>(true);
  const [showForces, setShowForces] = useState<boolean>(false);
  const [showAirflow, setShowAirflow] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAcademyOpen, setIsAcademyOpen] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(false); // Default OFF so blades can be placed first!

  // Quests & Work
  const [quests, setQuests] = useState<Quest[]>(INITIAL_QUESTS);
  const [workCompletedMap, setWorkCompletedMap] = useState<Record<WindmillPurpose, number>>({
    grain: 0,
    electricity: 0,
    water: 0,
    scifi: 0,
  });

  // 12 Hub Slots (Default 0 blades attached)
  const [slots, setSlots] = useState<BladeSlot[]>(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      slotIndex: i,
      angleDeg: i * 30,
      bladeTypeId: null,
      lengthScale: 1.0,
      pitchAngle: 15,
    }));
  });

  // Calculate live physics metrics
  const physics = useMemo(() => {
    return calculatePhysics(slots, windSpeedKmH);
  }, [slots, windSpeedKmH]);

  // Active Windmill Definition
  const currentWindmillType = useMemo(() => {
    return WINDMILL_TYPES.find((w) => w.id === currentPurpose)!;
  }, [currentPurpose]);

  // Audio Update & Work Ticker
  useEffect(() => {
    soundEngine.updatePhysicsAudio(
      windSpeedKmH,
      isSpinning ? physics.calculatedRPM : 0,
      isSpinning ? physics.wobbleSeverity : 0
    );

    if (isSpinning && physics.calculatedRPM > 2 && physics.outputPowerKW > 0) {
      const timer = setInterval(() => {
        setWorkCompletedMap((prev) => {
          const currentVal = prev[currentPurpose] || 0;
          const maxVal = currentWindmillType.targetMax;
          const increment = (physics.outputPowerKW * 0.15) + (physics.calculatedRPM * 0.02);
          return {
            ...prev,
            [currentPurpose]: Math.min(maxVal, Number((currentVal + increment).toFixed(1))),
          };
        });
      }, 300);

      return () => clearInterval(timer);
    }
  }, [physics, windSpeedKmH, currentPurpose, currentWindmillType, isSpinning]);

  // Quest Checker
  useEffect(() => {
    const activeSlots = slots.filter((s) => s.bladeTypeId !== null);

    setQuests((prevQuests) => {
      let questCompletedNow = false;

      const updated = prevQuests.map((quest) => {
        if (quest.isCompleted) return quest;

        let isDone = false;

        if (quest.id === 'classic_3') {
          if (
            activeSlots.length === 3 &&
            physics.balancePercentage >= 90 &&
            physics.calculatedRPM > 10
          ) {
            const mat1 = activeSlots[0].bladeTypeId;
            if (activeSlots.every((s) => s.bladeTypeId === mat1)) {
              isDone = true;
            }
          }
        } else if (quest.id === 'grain_master') {
          if (workCompletedMap.grain >= 50) {
            isDone = true;
          }
        } else if (quest.id === 'hybrid_balance') {
          if (activeSlots.length >= 2 && physics.balancePercentage >= 90 && physics.calculatedRPM > 10) {
            const types = new Set(activeSlots.map((s) => s.bladeTypeId));
            if (types.size >= 2) {
              isDone = true;
            }
          }
        } else if (quest.id === 'storm_survivor') {
          if (windSpeedKmH >= 70 && physics.calculatedRPM > 20 && physics.structuralStrain < 50) {
            isDone = true;
          }
        }

        if (isDone) {
          questCompletedNow = true;
          return { ...quest, isCompleted: true };
        }
        return quest;
      });

      if (questCompletedNow) {
        soundEngine.playChime();
      }

      return updated;
    });
  }, [slots, physics, workCompletedMap, windSpeedKmH]);

  const handleToggleMute = () => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  };

  const handleResetApp = () => {
    const defaultSlots: BladeSlot[] = Array.from({ length: 12 }, (_, i) => ({
      slotIndex: i,
      angleDeg: i * 30,
      bladeTypeId: null,
      lengthScale: 1.0,
      pitchAngle: 15,
    }));

    setSlots(defaultSlots);
    setWindSpeedKmH(35);
    setCurrentPurpose('electricity');
    setSelectedMaterial('carbon');
    setPitchAngle(15);
    setLengthScale(1.0);
    setIsSpinning(false);
    setWorkCompletedMap({ grain: 0, electricity: 0, water: 0, scifi: 0 });
  };

  const handleToggleSpin = () => {
    setIsSpinning((prev) => !prev);
  };

  const handleAttachToSocket = (slotIndex: number, mat: BladeMaterial) => {
    setSelectedMaterial(mat);
    setSlots((prevSlots) => {
      return prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? { ...s, bladeTypeId: mat, lengthScale, pitchAngle }
          : s
      );
    });
  };

  const handleMoveBlade = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setSlots((prevSlots) => {
      const newSlots = prevSlots.map((s) => ({ ...s }));
      const fromBlade = newSlots[fromIndex].bladeTypeId;
      const toBlade = newSlots[toIndex].bladeTypeId;

      newSlots[toIndex].bladeTypeId = fromBlade;
      newSlots[fromIndex].bladeTypeId = toBlade;
      return newSlots;
    });
  };

  const handleRemoveFromSocket = (slotIndex: number) => {
    setSlots((prevSlots) => {
      return prevSlots.map((s) =>
        s.slotIndex === slotIndex ? { ...s, bladeTypeId: null } : s
      );
    });
  };

  const handleClearAllBlades = () => {
    setSlots((prevSlots) =>
      prevSlots.map((s) => ({ ...s, bladeTypeId: null }))
    );
    setIsSpinning(false);
  };

  const handleAutoBalance = () => {
    setSlots((prevSlots) => {
      const activeMaterials = prevSlots
        .map((s) => s.bladeTypeId)
        .filter((b): b is BladeMaterial => b !== null);

      if (activeMaterials.length === 0) return prevSlots;

      const count = activeMaterials.length;
      const step = 12 / count; // e.g. 2 blades -> step 6 (0, 6), 3 blades -> step 4 (0, 4, 8)

      const newSlots = prevSlots.map((s) => ({ ...s, bladeTypeId: null }));

      for (let i = 0; i < count; i++) {
        const idx = Math.round(i * step) % 12;
        newSlots[idx].bladeTypeId = activeMaterials[i];
      }

      return newSlots;
    });
  };

  const handleDropBlade = (mat: BladeMaterial) => {
    setSelectedMaterial(mat);
    setSlots((prevSlots) => {
      const activeCount = prevSlots.filter((s) => s.bladeTypeId !== null).length;
      const newSlots = prevSlots.map((s) => ({ ...s }));
      if (activeCount === 0) {
        newSlots[0].bladeTypeId = mat;
      } else if (activeCount === 1 && newSlots[0].bladeTypeId !== null) {
        newSlots[6].bladeTypeId = mat;
      } else {
        const emptyIdx = newSlots.findIndex((s) => s.bladeTypeId === null);
        if (emptyIdx !== -1) {
          newSlots[emptyIdx].bladeTypeId = mat;
        }
      }
      return newSlots;
    });
  };

  return (
    <div className="min-h-screen bg-[#f4f4f0] text-slate-900 flex flex-col font-sans selection:bg-amber-300">
      {/* Header Navigation */}
      <HeaderNavbar
        onOpenAcademy={() => setIsAcademyOpen(true)}
        onResetApp={handleResetApp}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Canvas Viewport & Live Physics Monitor */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Main Simulation Stage */}
          <div className="w-full h-[360px] sm:h-[420px] md:h-[460px]">
            <WindmillCanvas
              windmillType={currentWindmillType}
              onSelectWindmillType={(type) => setCurrentPurpose(type.id as WindmillPurpose)}
              slots={slots}
              physics={physics}
              windSpeedKmH={windSpeedKmH}
              onSetWindSpeed={(speed) => setWindSpeedKmH(speed)}
              showCenterOfMass={showCenterOfMass}
              onToggleCenterOfMass={() => setShowCenterOfMass((prev) => !prev)}
              showForces={showForces}
              onToggleForces={() => setShowForces((prev) => !prev)}
              showAirflow={showAirflow}
              onToggleAirflow={() => setShowAirflow((prev) => !prev)}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              workCompleted={workCompletedMap[currentPurpose] || 0}
              isSpinning={isSpinning}
              onToggleSpin={handleToggleSpin}
              onAttachToSocket={handleAttachToSocket}
              onMoveBlade={handleMoveBlade}
              onRemoveFromSocket={handleRemoveFromSocket}
              onClearAllBlades={handleClearAllBlades}
              onAutoBalance={handleAutoBalance}
              selectedMaterial={selectedMaterial}
              onSelectMaterial={(mat) => setSelectedMaterial(mat)}
              onDropBlade={handleDropBlade}
            />
          </div>

          {/* Live Physics Metrics Dashboard */}
          <PhysicsDashboard
            physics={physics}
            windmillType={currentWindmillType}
            workCompleted={workCompletedMap[currentPurpose] || 0}
          />
        </div>

        {/* Right Column: Blade Studio Palette, Environment Controls & Quests */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Environment & Wind Controls */}
          <WindAndEnvironmentControls
            currentPurpose={currentPurpose}
            onSelectPurpose={(p) => setCurrentPurpose(p)}
            windSpeedKmH={windSpeedKmH}
            onUpdateWindSpeed={(s) => setWindSpeedKmH(s)}
            showCenterOfMass={showCenterOfMass}
            onToggleCenterOfMass={() => setShowCenterOfMass(!showCenterOfMass)}
            showForces={showForces}
            onToggleForces={() => setShowForces(!showForces)}
            showAirflow={showAirflow}
            onToggleAirflow={() => setShowAirflow(!showAirflow)}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            isSpinning={isSpinning}
            onToggleSpin={handleToggleSpin}
          />

          {/* Draggable Blade Rack Palette & Workshop */}
          <BladeStudio
            slots={slots}
            onUpdateSlots={(newSlots) => setSlots(newSlots)}
            selectedMaterial={selectedMaterial}
            onSelectMaterial={(mat) => setSelectedMaterial(mat)}
            pitchAngle={pitchAngle}
            onUpdatePitch={(p) => setPitchAngle(p)}
            lengthScale={lengthScale}
            onUpdateLength={(l) => setLengthScale(l)}
            balancePercentage={physics.balancePercentage}
            onAttachBladeToNextOpen={handleDropBlade}
          />

          {/* Science Quests & Badges */}
          <QuestsPanel quests={quests} />
        </div>
      </main>

      {/* Educational Academy Modal */}
      <EducationalInspectorModal
        isOpen={isAcademyOpen}
        onClose={() => setIsAcademyOpen(false)}
      />
    </div>
  );
}
