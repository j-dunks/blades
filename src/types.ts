export type WindmillPurpose = 'grain' | 'electricity' | 'water' | 'scifi';

export interface WindmillType {
  id: WindmillPurpose;
  name: string;
  tagline: string;
  description: string;
  iconName: string;
  targetOutputUnit: string;
  targetOutputLabel: string;
  targetMax: number;
  bgGradient: string;
  towerColor: string;
}

export type BladeMaterial = 'wood' | 'carbon' | 'steel' | 'bamboo' | 'rainbow' | 'feather' | 'saber';

export interface BladeType {
  id: BladeMaterial;
  name: string;
  materialName: string;
  description: string;
  massKg: number; // e.g. 15kg for wood, 5kg for carbon, 25kg for steel
  aerodynamicEfficiency: number; // 0.1 to 1.0 multiplier
  optimalPitch: number; // deg, e.g. 15 deg
  dragCoeff: number;
  colorPrimary: string;
  colorSecondary: string;
  texturePattern: string;
  flavorText: string;
}

export interface BladeSlot {
  slotIndex: number; // 0 to 11 (12 sockets around 360 deg, i.e., every 30 deg)
  angleDeg: number;  // 0, 30, 60, ... 330
  bladeTypeId: BladeMaterial | null;
  lengthScale: number; // 0.6x to 1.4x (default 1.0)
  pitchAngle: number;  // 0 to 45 deg (default 15)
}

export interface PhysicsMetrics {
  totalMassKg: number;
  centerOfMassX: number; // offset from hub center in cm
  centerOfMassY: number;
  unbalanceMagnitude: number; // e.g. kg*cm
  balancePercentage: number; // 0 - 100%
  aerodynamicTorque: number;
  netDrag: number;
  calculatedRPM: number;
  wobbleSeverity: number; // 0 (smooth) to 1 (violent)
  outputPowerKW: number;
  outputPerMinute: number; // grain kg/min or kW or L/min
  structuralStrain: number; // 0 to 100%
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  icon: string;
  targetPurpose?: WindmillPurpose;
  isCompleted: boolean;
  rewardBadge: string;
}
