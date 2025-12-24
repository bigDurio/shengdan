import { create } from 'zustand';
import { AppPhase, HandGesture } from './types';

interface AppState {
  phase: AppPhase;
  gesture: HandGesture;
  cameraEnabled: boolean;
  
  setPhase: (phase: AppPhase) => void;
  setGesture: (gesture: HandGesture) => void;
  setCameraEnabled: (enabled: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  phase: AppPhase.TREE,
  gesture: HandGesture.NONE,
  cameraEnabled: true, // Auto-start camera

  setPhase: (phase) => set({ phase }),
  setGesture: (gesture) => set({ gesture }),
  setCameraEnabled: (enabled) => set({ cameraEnabled: enabled }),
}));