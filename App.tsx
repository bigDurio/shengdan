import React, { Suspense } from 'react';
import Scene from './components/Scene';
import UI from './components/UI';
import HandTracker from './components/HandTracker';

const App: React.FC = () => {
  return (
    <main className="relative w-screen h-screen bg-black overflow-hidden selection:bg-yellow-500/30">
      <Suspense fallback={
        <div className="absolute inset-0 flex items-center justify-center bg-black text-white font-thin tracking-widest z-50">
           LOADING CHRISTMAS...
        </div>
      }>
        <Scene />
        <UI />
        <HandTracker />
      </Suspense>
    </main>
  );
};

export default App;
