import * as THREE from 'three';
import { ParticleData } from '../types';
import { PARTICLE_COUNT, COLORS } from '../constants';

// Spiral Tree Logic (Cone Shape) - Now more organic
const getSpiralTreePos = (height: number, radius: number): THREE.Vector3 => {
  const halfH = height / 2;
  
  // Distribution: heavily biased towards bottom to fill the wider volume
  let t = Math.random();
  t = Math.pow(t, 1.2); 
  
  const y = (t * height) - halfH;
  
  // Cone Radius: Tapers to near 0 at top
  let rMax = radius * (1.0 - t);
  if (rMax < 0.1) rMax = 0.1;
  
  // Spiral density with heavy randomness for organic look
  const angle = t * 80 * Math.PI + Math.random() * Math.PI * 2; 
  
  // Volumetric filling: 
  // We want a "fluffy" tree, not a hollow shell.
  // rRandom determines how far out from center. 
  // Mixing a strong outer shell preference with inner volume.
  const rRandom = Math.sqrt(Math.random()); 
  const r = rMax * (0.1 + rRandom * 0.9); 
  
  const x = r * Math.cos(angle);
  const z = r * Math.sin(angle);
  
  const pos = new THREE.Vector3(x, y, z);

  // Add "branch" noise - displace points slightly to break perfect spiral
  // This makes the tree look less like a geometric cone and more like a pine tree
  const branchNoise = 1.5;
  pos.x += (Math.random() - 0.5) * branchNoise;
  pos.y += (Math.random() - 0.5) * branchNoise;
  pos.z += (Math.random() - 0.5) * branchNoise;

  return pos;
};

// Helper to get random point in a sphere (Star Field)
const randomInSphere = (radius: number): THREE.Vector3 => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius; 
  const x = r * Math.sin(phi) * Math.cos(theta);
  const y = r * Math.sin(phi) * Math.sin(theta);
  const z = r * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};

// Generate points from text
const getTextPoints = (text: string): THREE.Vector3[] => {
  if (typeof document === 'undefined') return [];
  
  const isMobile = window.innerWidth < window.innerHeight;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  
  // Adjusted canvas size for potential multi-line text
  const width = 3000; 
  const height = 2000;
  canvas.width = width;
  canvas.height = height;
  
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isMobile) {
        // Portrait Mode: Stack text
        const fontSize = 350;
        ctx.font = `400 ${fontSize}px "Great Vibes", cursive`; 
        
        if (text === "Merry Christmas") {
            ctx.fillText("Merry", width / 2, height / 2 - 250);
            ctx.fillText("Christmas", width / 2, height / 2 + 150);
        } else {
             ctx.fillText(text, width / 2, height / 2);
        }
    } else {
        // Landscape Mode: Single line
        ctx.font = '400 300px "Great Vibes", cursive'; 
        ctx.fillText(text, width / 2, height / 2);
    }
    
    const imageData = ctx.getImageData(0, 0, width, height);
    const points: THREE.Vector3[] = [];
    const data = imageData.data;
    
    const step = 5; 
    
    for (let y = 0; y < height; y += step) { 
      for (let x = 0; x < width; x += step) {
        const alpha = data[(y * width + x) * 4];
        if (alpha > 128) {
          const scale = 0.045;
          const pX = (x - width / 2) * scale;
          const pY = -(y - height / 2) * scale;
          const pZ = 0;
          
          const jitter = 0.15;
          points.push(new THREE.Vector3(
              pX + (Math.random() - 0.5) * jitter, 
              pY + (Math.random() - 0.5) * jitter, 
              pZ + (Math.random() - 0.5) * 0.5 
          ));
        }
      }
    }
    return points;
  }
  return [];
};

export const generateParticles = (): ParticleData[] => {
  const particles: ParticleData[] = [];
  const textPoints = getTextPoints("Merry Christmas");
  
  // Ratio: 75% Ornaments (Defining the tree shape), 25% Dust
  const ornamentCount = Math.floor(PARTICLE_COUNT * 0.75);
  
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const isOrnament = i < ornamentCount;
    
    // 1. Tree Position (Cone)
    const treePos = isOrnament 
      ? getSpiralTreePos(30, 11) 
      : randomInSphere(20); 
      
    // Dust clusters slightly around tree
    if (!isOrnament) {
        const pos = getSpiralTreePos(30, 13);
        treePos.copy(pos.add(new THREE.Vector3((Math.random()-0.5)*4, (Math.random()-0.5)*4, (Math.random()-0.5)*4)));
    }

    // 2. Target Position
    let targetPos: THREE.Vector3;
    // Map text points. If we run out of text points, fallback to random background stars
    if (i < textPoints.length) {
      targetPos = textPoints[i];
    } else {
      // For excess particles, create a background halo
      const random = randomInSphere(60); 
      random.z -= 20; 
      targetPos = random;
    }
    
    // 3. Color & Size Logic
    let color = '#ffffff';
    let size = 0.1;
    
    if (isOrnament) {
        color = COLORS.ornaments[Math.floor(Math.random() * COLORS.ornaments.length)];
        size = 0.15 + Math.random() * 0.35; 
    } else {
        color = COLORS.dust;
        size = 0.05 + Math.random() * 0.15; 
    }

    particles.push({
      initialPos: new THREE.Vector3((Math.random()-0.5)*60, (Math.random()-0.5)*60, (Math.random()-0.5)*60),
      treePos,
      targetPos,
      color,
      size,
      type: isOrnament ? 'ORNAMENT' : 'DUST'
    });
  }
  return particles;
};