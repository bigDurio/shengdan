import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { useStore } from '../store';
import { AppPhase, HandGesture } from '../types';
import { generateParticles } from '../utils/geometry';

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();
const tempVec3 = new THREE.Vector3();

const ChristmasTree: React.FC = () => {
  const { phase, setPhase, gesture } = useStore();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  
  const { camera, mouse, size } = useThree();

  // Generate Data
  const particles = useMemo(() => generateParticles(), []);
  
  // Animation State
  // 0 = tree, 1 = exploded/text
  const progress = useRef(0); 
  
  // Initialize Particles
  useEffect(() => {
    if (meshRef.current) {
      particles.forEach((p, i) => {
        tempObject.position.copy(p.treePos);
        tempObject.scale.setScalar(p.size);
        tempObject.updateMatrix();
        meshRef.current!.setMatrixAt(i, tempObject.matrix);
        meshRef.current!.setColorAt(i, tempColor.set(p.color));
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [particles]);

  // Phase Transition Logic
  useEffect(() => {
    const isPortrait = size.width < size.height;

    if (phase === AppPhase.BLOOMING) {
      // Explode to Text/Stars
      gsap.to(progress, {
        current: 1,
        duration: 3,
        ease: "power2.out", 
        onComplete: () => setPhase(AppPhase.NEBULA)
      });
      
      // Camera Move - Adapt to aspect ratio
      // Portrait mode needs camera further back to fit the width of the text/content
      const targetZ = isPortrait ? 120 : 75;

      gsap.to(camera.position, {
        z: targetZ, 
        y: 0,
        x: 0,
        duration: 2.5
      });
    } else if (phase === AppPhase.COLLAPSING) {
      // Implode to Tree
      gsap.to(progress, {
        current: 0,
        duration: 2,
        ease: "back.out(0.8)",
        onComplete: () => setPhase(AppPhase.TREE)
      });
      
      // Restore camera to Tree View
      const targetZ = isPortrait ? 70 : 55;
      
      gsap.to(camera.position, {
        z: targetZ, 
        y: 0,
        x: 0,
        duration: 2.5
      });
    }
  }, [phase, setPhase, camera, size.width, size.height]);

  // Interaction & Animation Loop
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const isTree = progress.current < 0.1;
    const isTextPhase = progress.current > 0.9;
    
    if (meshRef.current) {
      particles.forEach((p, i) => {
        // Interpolate Position
        const currentBasePos = tempVec3.lerpVectors(p.treePos, p.targetPos, progress.current);
        
        // Float effect
        const floatIntensity = isTextPhase ? 0.02 : 0.05;
        
        // Add subtle movement
        currentBasePos.y += Math.sin(time * 0.8 + p.treePos.x) * floatIntensity;
        if (!isTree) {
             currentBasePos.x += Math.cos(time * 0.5 + p.treePos.y) * 0.02;
        }

        // Repulsion Logic (Mouse) - Only in Tree Mode
        if (isTree) {
          const mousePos = new THREE.Vector3(mouse.x * 14, mouse.y * 14, 0); 
          const dist = mousePos.distanceTo(currentBasePos);
          if (dist < 4.0) {
             const force = (4.0 - dist) * 1.5;
             const dir = currentBasePos.clone().sub(mousePos).normalize();
             currentBasePos.add(dir.multiplyScalar(force));
          }
        }

        tempObject.position.copy(currentBasePos);
        
        // Star Twinkle Logic
        let scale = p.size;
        
        if (isTextPhase) {
            const twinkle = Math.sin(time * 3 + i * 10) * 0.5 + 0.5;
            scale = p.size * (0.8 + twinkle * 0.4);
        } else {
            // Tree Mode: Sparkle Effect
            // Use sharp sine waves to create occasional bright flashes
            const flashRate = i % 3 === 0 ? 4 : 2;
            const flashOffset = i * 13.37;
            
            // Reduced power from 20 to 12 for softer edge
            // Reduced magnitude significantly to prevent blinding white spots
            const flash = Math.pow(Math.sin(time * flashRate + flashOffset), 12); 
            
            // Ornaments glisten (base scale + flash)
            if (p.type === 'DUST') {
                 // Dust glimmers subtly
                 scale = p.size * (0.6 + flash * 0.5);
            } else {
                 // Ornaments pulse gently instead of exploding in size
                 // Base 0.85, Flash adds 0.35 max
                 scale = p.size * (0.85 + flash * 0.35);
            }
            
            // Random rotation enhances the feeling of suspended particles
            tempObject.rotation.z = time * 0.2 + i;
            tempObject.rotation.x = time * 0.1 + i;
        }

        tempObject.scale.setScalar(scale);
        tempObject.updateMatrix();
        meshRef.current!.setMatrixAt(i, tempObject.matrix);
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Group Rotation
    if (groupRef.current) {
      if (isTextPhase) {
         groupRef.current.rotation.y = Math.sin(time * 0.5) * 0.1;
         if (gesture === HandGesture.OPEN_PALM) {
             groupRef.current.rotation.y += Math.sin(time * 2) * 0.2;
         }
      } else {
         groupRef.current.rotation.y = time * 0.2;
      }
    }
  });

  return (
    <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, particles.length]}>
        {/* Changed from octahedron to low-poly sphere for round, glowing look */}
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial 
          color="#ffffff" 
          transparent 
          opacity={0.95} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
      
      {/* Star on top */}
      <Billboard position={[0, 15, 0]} follow={true}>
          <Text
            font="https://fonts.gstatic.com/s/raleway/v14/1Ptrg8zYS_SKggPNwK4vaqI.woff" 
            fontSize={3}
            color="#FFFFFF"
            fillOpacity={1 - progress.current} 
            outlineWidth={0.05}
            outlineColor="#00BFFF"
            outlineOpacity={1 - progress.current}
          >
            ★
          </Text>
      </Billboard>
    </group>
  );
};

export default ChristmasTree;