import React, { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Gesture } from '../lib/gestureUtils';

interface ThreeSceneProps {
  gesture: Gesture;
}

const PARTICLE_COUNT = 1000;

export const ThreeScene: React.FC<ThreeSceneProps> = ({ gesture }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);
  const transitionRef = useRef(0); // -1 (condensed) to 1 (exploded)
  const gestureRef = useRef(gesture);

  useEffect(() => {
    gestureRef.current = gesture;
  }, [gesture]);
  
  // Create scene, camera, renderer
  const scene = useMemo(() => new THREE.Scene(), []);
  const camera = useMemo(() => {
    const cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    cam.position.z = 5;
    cam.position.y = 1;
    return cam;
  }, []);
  
  const renderer = useMemo(() => {
    const res = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    res.setPixelRatio(window.devicePixelRatio);
    res.setSize(window.innerWidth, window.innerHeight);
    return res;
  }, []);

  // Particle positions for different states
  const particles = useMemo(() => {
    const treePos = new Float32Array(PARTICLE_COUNT * 3);
    const explodePos = new Float32Array(PARTICLE_COUNT * 3);
    const condensePos = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;

      // 1. Christmas Tree Shape
      // Conical body (0 to -3 in Y)
      const height = Math.random() * 3.5;
      const radiusAtHeight = (height / 3.5) * 1.5;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radiusAtHeight;
      
      // Tree is inverted cone, so let's shift it
      // Star is at top (y=2), tree goes down to -1.5
      const y = 1.8 - height;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      
      // Top star points (special handling for first 15% particles)
      const starLimit = Math.floor(PARTICLE_COUNT * 0.15);
      if (i < starLimit) {
        const theta = (i / starLimit) * Math.PI * 2 * 2; // two loops for star points
        const rStar = i % 2 === 0 ? 0.4 : 0.15;
        treePos[i3] = Math.cos(theta) * rStar;
        treePos[i3 + 1] = 2.0 + (Math.random() - 0.5) * 0.1;
        treePos[i3 + 2] = Math.sin(theta) * rStar;
        
        colors[i3] = 1.0; // Yellow Star
        colors[i3 + 1] = 0.9;
        colors[i3 + 2] = 0.0;
      } else {
        treePos[i3] = x;
        treePos[i3 + 1] = y;
        treePos[i3 + 2] = z;

        // Colors: mostly green, some ornaments
        if (Math.random() > 0.96) {
          // Ornament
          const ornamentColors = [
            [1, 0, 0], // Red
            [0, 0.5, 1], // Blue
            [1, 0.8, 0], // Gold
            [1, 0, 1], // Pink
          ];
          const choice = ornamentColors[Math.floor(Math.random() * ornamentColors.length)];
          colors[i3] = choice[0];
          colors[i3 + 1] = choice[1];
          colors[i3 + 2] = choice[2];
        } else {
          // Green branch
          colors[i3] = 0.1 + Math.random() * 0.1;
          colors[i3 + 1] = 0.5 + Math.random() * 0.4;
          colors[i3 + 2] = 0.1 + Math.random() * 0.1;
        }
      }

      // 2. Explode Shape (Random Sphere)
      const u = Math.random();
      const v = Math.random();
      const thetaExp = 2 * Math.PI * u;
      const phiExp = Math.acos(2 * v - 1);
      const rExp = 4 + Math.random() * 6;
      explodePos[i3] = rExp * Math.sin(phiExp) * Math.cos(thetaExp);
      explodePos[i3 + 1] = rExp * Math.sin(phiExp) * Math.sin(thetaExp);
      explodePos[i3 + 2] = rExp * Math.cos(phiExp);

      // 3. Condense Shape (Small Core)
      const rCon = Math.pow(Math.random(), 0.5) * 0.3;
      const thetaCon = Math.random() * Math.PI * 2;
      const phiCon = Math.acos(Math.random() * 2 - 1);
      condensePos[i3] = rCon * Math.sin(phiCon) * Math.cos(thetaCon);
      condensePos[i3 + 1] = rCon * Math.sin(phiCon) * Math.sin(thetaCon);
      condensePos[i3 + 2] = rCon * Math.cos(phiCon);
    }

    return { treePos, explodePos, condensePos, colors };
  }, []);

  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    
    containerRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(particles.treePos), 3));
    geometry.setAttribute('treePos', new THREE.BufferAttribute(particles.treePos, 3));
    geometry.setAttribute('explodePos', new THREE.BufferAttribute(particles.explodePos, 3));
    geometry.setAttribute('condensePos', new THREE.BufferAttribute(particles.condensePos, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(particles.colors, 3));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTransition: { value: 0 }, // -1 condense, 0 tree, 1 explode
      },
      vertexShader: `
        attribute vec3 treePos;
        attribute vec3 explodePos;
        attribute vec3 condensePos;
        attribute vec3 color;
        uniform float uTime;
        uniform float uTransition;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          
          vec3 targetPos;
          if (uTransition < 0.0) {
            targetPos = mix(treePos, condensePos, -uTransition);
          } else {
            targetPos = mix(treePos, explodePos, uTransition);
          }
          
          // Add some subtle movement
          targetPos.x += sin(uTime * 0.5 + treePos.y * 2.0) * 0.05;
          targetPos.z += cos(uTime * 0.5 + treePos.x * 2.0) * 0.05;

          vec4 mvPosition = modelViewMatrix * vec4(targetPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          // Particle size based on distance and state
          float size = 4.0;
          if (uTransition > 0.5) size = mix(4.0, 2.0, (uTransition - 0.5) * 2.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          
          vAlpha = 0.8 + 0.2 * sin(uTime * 2.0 + position.x);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float dist = distance(gl_PointCoord, vec2(0.5));
          if (dist > 0.5) discard;
          
          float glow = 1.0 - (dist * 2.0);
          gl_FragColor = vec4(vColor, vAlpha * glow);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);
    // @ts-ignore
    pointsRef.current = points;
    // @ts-ignore
    materialRef.current = material;

    // Background Stars
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(2000 * 3);
    for (let i = 0; i < 2000; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 50;
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 50;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.5 });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const animate = (time: number) => {
      const t = time * 0.001;
      
      // Update Uniforms
      if (materialRef.current) {
        materialRef.current.uniforms.uTime.value = t;
        
        // Smoothly adjust transition
        let targetT = 0;
        const currentGesture = gestureRef.current;
        if (currentGesture === 'OPEN') targetT = 1;
        else if (currentGesture === 'CLOSED') targetT = -1;
        
        transitionRef.current += (targetT - transitionRef.current) * 0.05;
        materialRef.current.uniforms.uTransition.value = transitionRef.current;
      }

      // Rotate scene slightly
      if (pointsRef.current) {
        pointsRef.current.rotation.y = t * 0.1;
      }
      stars.rotation.y = t * 0.02;

      renderer.render(scene, camera);
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(requestRef.current);
      if (containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, [particles, scene, camera, renderer]);

  return <div ref={containerRef} className="fixed inset-0 w-full h-full bg-[#08080a]" />;
};
