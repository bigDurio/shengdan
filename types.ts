import { Vector3 } from 'three';

export enum AppPhase {
  TREE = 'tree',
  BLOOMING = 'blooming',
  NEBULA = 'nebula', // Represents the 'Dan' text phase
  COLLAPSING = 'collapsing'
}

export enum HandGesture {
  NONE = 'None',
  OPEN_PALM = 'Open Palm',
  CLOSED_FIST = 'Closed Fist'
}

export type ParticleType = 'ORNAMENT' | 'DUST';

export interface ParticleData {
  initialPos: Vector3; // Starting pos
  treePos: Vector3;    // Spiral Tree position
  targetPos: Vector3;  // Text position or Star field position
  color: string;
  size: number;
  type: ParticleType;
}