import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Sparkles, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import ChristmasTree from './ChristmasTree';
import { useStore } from '../store';
import { AppPhase } from '../types';

const Scene: React.FC = () => {
  const { phase } = useStore();

  return (
    <div className="w-full h-screen bg-black">
      {/* Moved camera back to Z=55 for a full view of the tree including star and floor reflections */}
      <Canvas camera={{ position: [0, 0, 55], fov: 45 }}>
        {/* Deep Black Background */}
        <color attach="background" args={['#020205']} />
        
        {/* Environment & Lights */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer form="circle" intensity={3} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
            <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
            <Lightformer form="circle" intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
          </group>
        </Environment>
        
        <ambientLight intensity={0.2} color="#001133" /> 
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#44aaff" distance={50} decay={2} /> 
        <pointLight position={[-10, 5, -10]} intensity={1.0} color="#ff88cc" distance={50} decay={2} /> 
        <spotLight 
            position={[0, 30, 0]} 
            angle={0.2} 
            penumbra={1} 
            intensity={2} 
            color="#ffffff" 
            castShadow 
        /> 

        {/* New Distant Star Layer - Very subtle depth */}
        {/* Note: The Stars component doesn't standardly accept a color prop in all versions, but we add it for completeness.
            Increased radius and low count for background depth. */}
        <Stars radius={300} depth={100} count={200} factor={6} saturation={1} fade speed={0.5} />
        
        {/* Distant Background Stars */}
        <Stars radius={200} depth={50} count={500} factor={4} saturation={0} fade speed={0.5} />

        {/* Mid-range Stars - Blue/White themed */}
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        {/* Layer 1: Heavy, slow falling snow (The "Flakes") */}
        <Sparkles 
            count={3000} 
            scale={[60, 40, 60]} // Wider area
            size={3} 
            speed={0.4} 
            opacity={0.8} 
            color="#ffffff"
            position={[0, 10, 0]}
            noise={0.5}
        />

        {/* Layer 2: Fine, fast drifting snow (The "Storm" ambience) */}
        <Sparkles 
            count={5000} 
            scale={[80, 60, 80]} // Massive volume
            size={1.2} 
            speed={0.8} 
            opacity={0.4} 
            color="#ccffff"
            position={[0, 0, 0]}
            noise={1}
        />

        {/* Original ambient floor sparkles (Ground reflection feeling) */}
        <Sparkles count={300} scale={[20, 2, 20]} size={4} speed={0.2} opacity={0.5} color="#ccffff" position={[0, -10, 0]} />

        {/* Main Content */}
        <ChristmasTree />

        {/* Post Processing */}
        <EffectComposer enableNormalPass={false}>
          {/* Reduced Intensity and Threshold for softer glow */}
          <Bloom luminanceThreshold={0.65} mipmapBlur intensity={1.0} radius={0.6} />
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>

        {/* Controls */}
        <OrbitControls 
            enableZoom={phase === AppPhase.NEBULA} 
            enablePan={false} 
            maxPolarAngle={Math.PI / 1.5}
            minPolarAngle={Math.PI / 3}
            autoRotate={phase === AppPhase.TREE}
            autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
};

export default Scene;