import React, { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { Hands, Results } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { HAND_CONNECTIONS } from '@mediapipe/hands';
import { Gesture, detectGesture } from '../lib/gestureUtils';

interface GestureManagerProps {
  onGestureDetected: (gesture: Gesture) => void;
}

export const GestureManager: React.FC<GestureManagerProps> = ({ onGestureDetected }) => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults((results: Results) => {
      if (!canvasRef.current || !webcamRef.current?.video) return;

      const canvasCtx = canvasRef.current.getContext('2d');
      if (!canvasCtx) return;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      
      // Draw mirror results
      canvasCtx.translate(canvasRef.current.width, 0);
      canvasCtx.scale(-1, 1);
      
      canvasCtx.drawImage(
        results.image,
        0,
        0,
        canvasRef.current.width,
        canvasRef.current.height
      );

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        setIsActive(true);
        const landmarks = results.multiHandLandmarks[0];
        
        // Custom gesture detection
        const gesture = detectGesture(landmarks);
        onGestureDetected(gesture);

        // Draw landmarks for user feedback
        drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
          color: '#00FF7F',
          lineWidth: 2,
        });
        drawLandmarks(canvasCtx, landmarks, {
          color: '#FF6347',
          lineWidth: 1,
          radius: 2,
        });
      } else {
        setIsActive(false);
        onGestureDetected('NEUTRAL');
      }
      canvasCtx.restore();
    });

    handsRef.current = hands;

    let isRunning = true;
    const processVideo = async () => {
      if (webcamRef.current?.video?.readyState === 4 && handsRef.current) {
        await handsRef.current.send({ image: webcamRef.current.video });
      }
      if (isRunning) {
        requestAnimationFrame(processVideo);
      }
    };

    processVideo();

    return () => {
      isRunning = false;
      hands.close();
    };
  }, [onGestureDetected]);

  return (
    <div className="fixed bottom-6 right-6 z-50 overflow-hidden rounded-2xl border-2 border-white/10 bg-black/40 shadow-2xl backdrop-blur-xl transition-all hover:scale-105">
      <div className="relative h-40 w-52 overflow-hidden bg-zinc-900">
        <Webcam
          ref={webcamRef}
          mirrored
          className="invisible absolute h-full w-full object-cover"
          videoConstraints={{
            width: 640,
            height: 480,
            facingMode: 'user',
          }}
        />
        <canvas
          ref={canvasRef}
          className="h-full w-full object-cover opacity-80"
          width={640}
          height={480}
        />
        
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 bg-gradient-to-t from-black/80 to-transparent p-2 text-[10px] font-medium tracking-wider text-white">
           <div className={`flex items-center gap-1.5`}>
             <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
             {isActive ? 'GESTURE ACTIVE' : 'NO HAND DETECTED'}
           </div>
        </div>
      </div>
    </div>
  );
};
