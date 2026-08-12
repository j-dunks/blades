import { BladeSlot, PhysicsMetrics } from '../types';
import { BLADE_TYPES } from '../data/windmillData';

export function calculatePhysics(
  slots: BladeSlot[],
  windSpeedKmH: number
): PhysicsMetrics {
  const activeSlots = slots.filter((s) => s.bladeTypeId !== null);

  if (activeSlots.length === 0) {
    return {
      totalMassKg: 0,
      centerOfMassX: 0,
      centerOfMassY: 0,
      unbalanceMagnitude: 0,
      balancePercentage: 100,
      aerodynamicTorque: 0,
      netDrag: 0,
      calculatedRPM: 0,
      wobbleSeverity: 0,
      outputPowerKW: 0,
      outputPerMinute: 0,
      structuralStrain: 0,
    };
  }

  let totalMassKg = 0;
  let sumMx = 0;
  let sumMy = 0;
  let totalAeroTorque = 0;
  let totalDragCoeff = 0;

  activeSlots.forEach((slot) => {
    const bladeDef = BLADE_TYPES.find((b) => b.id === slot.bladeTypeId);
    if (!bladeDef) return;

    // Mass calculation
    const bladeMass = bladeDef.massKg * slot.lengthScale;
    totalMassKg += bladeMass;

    // Angle in radians (-90deg offset so 0deg is top 12 o'clock)
    const angleRad = ((slot.angleDeg - 90) * Math.PI) / 180;

    // Center of mass along radial length (cm)
    const radiusCm = 55 * slot.lengthScale;

    sumMx += bladeMass * radiusCm * Math.cos(angleRad);
    sumMy += bladeMass * radiusCm * Math.sin(angleRad);

    // Aerodynamic torque calculation
    // Pitch factor: optimal pitch around 12°-20°. 0° flat has high drag, 45° feathering drops torque
    const pitchRad = (slot.pitchAngle * Math.PI) / 180;
    const pitchFactor = Math.sin(2 * pitchRad); // peaks at 45°, but realistic angle factor
    const pitchOptimalBonus = Math.max(
      0.1,
      1 - Math.abs(slot.pitchAngle - bladeDef.optimalPitch) / 35
    );

    const bladeTorque =
      Math.pow(windSpeedKmH, 1.25) *
      bladeDef.aerodynamicEfficiency *
      pitchFactor *
      pitchOptimalBonus *
      Math.pow(slot.lengthScale, 1.3);

    totalAeroTorque += bladeTorque;
    totalDragCoeff += bladeDef.dragCoeff * slot.lengthScale;
  });

  // Center of Mass relative offset (cm)
  const centerOfMassX = totalMassKg > 0 ? sumMx / totalMassKg : 0;
  const centerOfMassY = totalMassKg > 0 ? sumMy / totalMassKg : 0;

  // Unbalance vector magnitude in kg*cm
  const unbalanceMagnitude = Math.sqrt(sumMx * sumMx + sumMy * sumMy);

  // Normalized unbalance per unit mass (offset in cm)
  const cmOffsetCm = Math.sqrt(
    centerOfMassX * centerOfMassX + centerOfMassY * centerOfMassY
  );

  // Balance percentage score (0% to 100%)
  // Perfect symmetry -> cmOffsetCm < 0.1 -> 100%
  const balancePercentage = Math.max(
    0,
    Math.min(100, Math.round(100 * Math.exp(-0.08 * cmOffsetCm)))
  );

  // Wobble severity (0 to 1)
  // Higher unbalance + higher speed = violent wobble!
  const wobbleFactor = Math.min(1.0, cmOffsetCm / 25);

  // Speed calculation (RPM)
  const baseFriction = 3 + totalMassKg * 0.12;
  const aerodynamicDrag = totalDragCoeff * 0.8;

  let rawRPM = 0;
  if (windSpeedKmH > 2) {
    const netDrive = totalAeroTorque / (baseFriction + aerodynamicDrag);
    rawRPM = Math.min(180, Math.max(0, netDrive * 2.2));
  }

  // Wobble reduces effective RPM and causes energy loss
  const wobbleSeverity = Math.min(
    1.0,
    wobbleFactor * Math.min(1.2, rawRPM / 40)
  );

  // Effective RPM with vibration loss
  const calculatedRPM = Math.max(0, rawRPM * (1 - 0.35 * wobbleSeverity));

  // Power output in kW
  const efficiencyLoss = 1 - 0.75 * wobbleSeverity;
  const outputPowerKW = Math.max(
    0,
    Number(
      (
        (totalAeroTorque * calculatedRPM * efficiencyLoss) /
        3800
      ).toFixed(1)
    )
  );

  // Output per minute
  const outputPerMinute = Number(
    (outputPowerKW * 0.85 + calculatedRPM * 0.15).toFixed(1)
  );

  // Structural strain %
  const strainFromWind = (windSpeedKmH / 100) * 35;
  const strainFromWobble = wobbleSeverity * 55;
  const strainFromMass = (totalMassKg / 200) * 10;
  const structuralStrain = Math.min(
    100,
    Math.round(strainFromWind + strainFromWobble + strainFromMass)
  );

  return {
    totalMassKg: Math.round(totalMassKg),
    centerOfMassX: Number(centerOfMassX.toFixed(1)),
    centerOfMassY: Number(centerOfMassY.toFixed(1)),
    unbalanceMagnitude: Math.round(unbalanceMagnitude),
    balancePercentage,
    aerodynamicTorque: Math.round(totalAeroTorque),
    netDrag: Number(totalDragCoeff.toFixed(2)),
    calculatedRPM: Math.round(calculatedRPM),
    wobbleSeverity: Number(wobbleSeverity.toFixed(2)),
    outputPowerKW,
    outputPerMinute,
    structuralStrain,
  };
}
