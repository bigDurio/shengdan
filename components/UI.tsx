import React from 'react';
import { useStore } from '../store';
import { AppPhase, HandGesture } from '../types';

const UI: React.FC = () => {
  const { 
    phase, 
    gesture, 
    cameraEnabled, 
    setCameraEnabled, 
    setPhase 
  } = useStore();

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10">
      
      {/* Top Left: Status & Instructions */}
      <div className="glass-panel p-4 rounded-xl max-w-xs pointer-events-auto">
        <h2 className="text-sm font-bold text-blue-400 mb-2 uppercase tracking-widest">Controls</h2>
        <div className="space-y-2 text-sm text-gray-200">
           <div className="flex items-center justify-between">
              <span>Status:</span>
              <span className={`px-2 py-0.5 rounded text-xs font-bold ${phase === AppPhase.TREE ? 'bg-green-500/20 text-green-300' : 'bg-blue-500/20 text-blue-300'}`}>
                {phase === AppPhase.NEBULA ? 'MERRY CHRISTMAS' : phase.toUpperCase()}
              </span>
           </div>
           <div className="flex items-center justify-between">
              <span>Gesture:</span>
              <span className="font-mono text-xs">{gesture}</span>
           </div>
           
           <hr className="border-white/10 my-2"/>
           
           {phase === AppPhase.TREE && (
             <p className="text-xs opacity-70">Show <strong className="text-white">OPEN PALM</strong> to trigger the magic explosion.</p>
           )}
           {phase === AppPhase.NEBULA && (
             <p className="text-xs opacity-70">Show <strong className="text-white">FIST</strong> to bring the tree back.</p>
           )}
        </div>

        {/* Manual Triggers for those without Camera */}
        <div className="mt-4 flex gap-2">
            {phase === AppPhase.TREE && (
                <button 
                    onClick={() => setPhase(AppPhase.BLOOMING)}
                    className="flex-1 bg-white/10 hover:bg-white/20 py-1 px-2 rounded text-xs transition-colors"
                >
                    Bloom
                </button>
            )}
             {phase === AppPhase.NEBULA && (
                <button 
                    onClick={() => setPhase(AppPhase.COLLAPSING)}
                    className="flex-1 bg-white/10 hover:bg-white/20 py-1 px-2 rounded text-xs transition-colors"
                >
                    Reset
                </button>
            )}
        </div>
      </div>

      {/* Center: Main Title REMOVED as per request */}

      {/* Top Right: Camera Toggle */}
      <div className="absolute top-8 right-8 flex flex-col items-end pointer-events-auto space-y-4">
        <button 
            onClick={() => setCameraEnabled(!cameraEnabled)}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-wider backdrop-blur-md transition-all border ${cameraEnabled ? 'bg-red-500/20 border-red-500/50 text-red-200' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
        >
            {cameraEnabled ? 'DISABLE CAM' : 'ENABLE GESTURES'}
        </button>
      </div>

      <style>{`
        .glass-panel {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </div>
  );
};

export default UI;