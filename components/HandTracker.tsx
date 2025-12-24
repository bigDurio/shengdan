import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { useStore } from '../store';
import { HandGesture, AppPhase } from '../types';

const HandTracker: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);
  const transitionTimeoutRef = useRef<number | null>(null);

  // Gesture Stability Buffer - Reduced length for faster response
  const gestureHistory = useRef<HandGesture[]>([]);
  const HISTORY_LENGTH = 5; 

  const { cameraEnabled, setGesture, setPhase } = useStore();

  useEffect(() => {
    const initHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        try {
            handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                delegate: "GPU"
              },
              runningMode: "VIDEO",
              numHands: 1
            });
        } catch (gpuError) {
            console.warn("GPU initialization failed, falling back to CPU", gpuError);
            handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                delegate: "CPU"
              },
              runningMode: "VIDEO",
              numHands: 1
            });
        }
        
        setLoaded(true);
      } catch (err) {
        console.error("Failed to load hand tracker", err);
        setError(`AI Model Load Failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    initHandLandmarker();
  }, []);

  const detectGesture = (landmarks: any[]) => {
    if (!landmarks || landmarks.length === 0) return HandGesture.NONE;
    
    const lm = landmarks[0];
    const fingers = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
    let extendedCount = 0;
    
    // Check Thumb (x diff)
    const thumbIsExtended = Math.abs(lm[4].x - lm[2].x) > 0.04;
    if (thumbIsExtended) extendedCount++;

    fingers.forEach(tip => {
      // Tip should be higher (lower Y value) than PIP joint for extension
      if (lm[tip].y < lm[tip - 2].y) extendedCount++;
    });

    // Thresholds
    if (extendedCount >= 4) return HandGesture.OPEN_PALM;
    if (extendedCount <= 1) return HandGesture.CLOSED_FIST; // Allows strict fist or fist with slight thumb
    return HandGesture.NONE;
  };

  const getStableGesture = (newGesture: HandGesture): HandGesture => {
    gestureHistory.current.push(newGesture);
    if (gestureHistory.current.length > HISTORY_LENGTH) {
      gestureHistory.current.shift();
    }

    const allSame = gestureHistory.current.every(g => g === newGesture);
    
    if (allSame && gestureHistory.current.length === HISTORY_LENGTH) {
      return newGesture;
    }
    
    return HandGesture.NONE;
  };

  const predictWebcam = () => {
    if (handLandmarkerRef.current && videoRef.current && videoRef.current.readyState === 4) {
      const startTimeMs = performance.now();
      const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
      
      let rawGesture = HandGesture.NONE;
      if (results.landmarks && results.landmarks.length > 0) {
        rawGesture = detectGesture(results.landmarks);
      }

      const stableGesture = getStableGesture(rawGesture);
      // Access current phase directly to avoid stale closures in the loop
      const currentPhase = useStore.getState().phase;

      if (stableGesture !== HandGesture.NONE) {
          setGesture(stableGesture);

          // State Machine Trigger
          if (stableGesture === HandGesture.OPEN_PALM && currentPhase === AppPhase.TREE) {
              setPhase(AppPhase.BLOOMING);
              gestureHistory.current = []; // Reset history to prevent double triggers
          } else if (stableGesture === HandGesture.CLOSED_FIST && currentPhase === AppPhase.NEBULA) {
              // Add delay for closing to prevent accidental triggers
              if (transitionTimeoutRef.current === null) {
                  transitionTimeoutRef.current = window.setTimeout(() => {
                      setPhase(AppPhase.COLLAPSING);
                      gestureHistory.current = [];
                      transitionTimeoutRef.current = null;
                  }, 1200); // 1.2 second delay
              }
          }
      }

      // If gesture changes or is lost, cancel the pending transition
      if (transitionTimeoutRef.current !== null && stableGesture !== HandGesture.CLOSED_FIST) {
          clearTimeout(transitionTimeoutRef.current);
          transitionTimeoutRef.current = null;
      }
    }
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  useEffect(() => {
    if (cameraEnabled && loaded) {
      const startCamera = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener("loadeddata", predictWebcam);
          }
        } catch (err) {
            console.error(err);
            setError("Camera Access Denied");
        }
      };
      startCamera();
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
         videoRef.current.srcObject = null;
      }
    }
    return () => {
       if (requestRef.current) cancelAnimationFrame(requestRef.current);
       if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraEnabled, loaded]);


  return (
    // Hidden container: keeps video in DOM for logic, but invisible to user
    <div className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-none z-0 overflow-hidden">
       <video ref={videoRef} className="w-full h-full object-cover transform scale-x-[-1]" autoPlay playsInline muted />
       {error && <div className="hidden">{error}</div>}
    </div>
  );
};

export default HandTracker;