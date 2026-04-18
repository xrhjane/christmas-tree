import { LandmarkList } from '@mediapipe/hands';

export type Gesture = 'OPEN' | 'CLOSED' | 'NEUTRAL';

/**
 * Detects if the hand is open, closed (fist), or neutral.
 * Logic: Compares the distance between finger tips and their corresponding knuckles.
 */
export function detectGesture(landmarks: LandmarkList): Gesture {
  // Landmarks for tips and knuckles
  const fingerTips = [8, 12, 16, 20]; // index, middle, ring, pinky
  const knuckles = [5, 9, 13, 17];
  
  let extendedFingers = 0;
  
  for (let i = 0; i < fingerTips.length; i++) {
    const tip = landmarks[fingerTips[i]];
    const knuckle = landmarks[knuckles[i]];
    const palm = landmarks[0];
    
    // Distance from palm to tip vs distance from palm to knuckle
    const distTip = Math.sqrt(
      Math.pow(tip.x - palm.x, 2) + Math.pow(tip.y - palm.y, 2)
    );
    const distKnuckle = Math.sqrt(
      Math.pow(knuckle.x - palm.x, 2) + Math.pow(knuckle.y - palm.y, 2)
    );
    
    // If tip is significantly further from palm than knuckle, finger is extended
    if (distTip > distKnuckle * 1.2) {
      extendedFingers++;
    }
  }

  // Thumb detection (simpler)
  const thumbTip = landmarks[4];
  const thumbBase = landmarks[2];
  const thumbDist = Math.sqrt(Math.pow(thumbTip.x - thumbBase.x, 2) + Math.pow(thumbTip.y - thumbBase.y, 2));
  if (thumbDist > 0.1) extendedFingers++;

  if (extendedFingers >= 4) return 'OPEN';
  if (extendedFingers <= 1) return 'CLOSED';
  return 'NEUTRAL';
}
