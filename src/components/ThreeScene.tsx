import React, { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Gesture } from '../lib/gestureUtils';
import { createParticleSpriteTexture } from '../lib/particleSpriteTexture';

interface ThreeSceneProps {
  gesture: Gesture;
}

/** Denser tree like reference; more points = fuller cone */
const PARTICLE_COUNT = 4000;
/** One mega star + halo ring, then cone body */
const HALO_COUNT = 48;
const TREE_START = 1 + HALO_COUNT;

export const ThreeScene: React.FC<ThreeSceneProps> = ({ gesture }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);
  const transitionRef = useRef(0);
  const gestureRef = useRef(gesture);
  const pointsRef = useRef<THREE.Points | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  useEffect(() => {
    gestureRef.current = gesture;
  }, [gesture]);

  const scene = useMemo(() => {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x08080a);
    return s;
  }, []);

  const camera = useMemo(() => {
    const cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    cam.position.set(0, 0.92, 5.25);
    return cam;
  }, []);

  const renderer = useMemo(() => {
    const res = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    res.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    res.setSize(window.innerWidth, window.innerHeight);
    res.setClearColor(0x08080a, 1);
    res.outputColorSpace = THREE.SRGBColorSpace;
    res.toneMapping = THREE.ACESFilmicToneMapping;
    res.toneMappingExposure = 1.08;
    return res;
  }, []);

  const particles = useMemo(() => {
    const treePos = new Float32Array(PARTICLE_COUNT * 3);
    const explodePos = new Float32Array(PARTICLE_COUNT * 3);
    const condensePos = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizeScale = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;

      if (i === 0) {
        treePos[i3] = 0;
        treePos[i3 + 1] = 2.14;
        treePos[i3 + 2] = 0;
        colors[i3] = 1.0;
        colors[i3 + 1] = 0.98;
        colors[i3 + 2] = 0.78;
        sizeScale[i] = 26;
      } else if (i < TREE_START) {
        const hi = i - 1;
        const theta = (hi / HALO_COUNT) * Math.PI * 2 * 2;
        const rStar = hi % 2 === 0 ? 0.38 : 0.2;
        treePos[i3] = Math.cos(theta) * rStar;
        treePos[i3 + 1] = 2.02 + (Math.random() - 0.5) * 0.06;
        treePos[i3 + 2] = Math.sin(theta) * rStar;
        colors[i3] = 1.0;
        colors[i3 + 1] = 0.94 + Math.random() * 0.04;
        colors[i3 + 2] = 0.45 + Math.random() * 0.25;
        sizeScale[i] = 1.85 + (hi % 4) * 0.12;
      } else {
        const height = Math.random() * 3.55;
        const radiusAtHeight = (height / 3.55) * 1.48;
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radiusAtHeight;

        const y = 1.78 - height;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;

        treePos[i3] = x;
        treePos[i3 + 1] = y;
        treePos[i3 + 2] = z;

        if (Math.random() > 0.92) {
          const ornamentColors = [
            [1, 0.12, 0.12],
            [0.2, 0.55, 1],
            [1, 0.82, 0.15],
            [1, 0.35, 0.85],
          ];
          const choice = ornamentColors[Math.floor(Math.random() * ornamentColors.length)];
          colors[i3] = choice[0];
          colors[i3 + 1] = choice[1];
          colors[i3 + 2] = choice[2];
          sizeScale[i] = 1.22;
        } else {
          colors[i3] = 0.08 + Math.random() * 0.12;
          colors[i3 + 1] = 0.48 + Math.random() * 0.42;
          colors[i3 + 2] = 0.08 + Math.random() * 0.12;
          sizeScale[i] = 1.0;
        }
      }

      const u = Math.random();
      const v = Math.random();
      const thetaExp = 2 * Math.PI * u;
      const phiExp = Math.acos(2 * v - 1);
      const rExp = 4 + Math.random() * 6;
      explodePos[i3] = rExp * Math.sin(phiExp) * Math.cos(thetaExp);
      explodePos[i3 + 1] = rExp * Math.sin(phiExp) * Math.sin(thetaExp);
      explodePos[i3 + 2] = rExp * Math.cos(phiExp);

      const rCon = Math.pow(Math.random(), 0.5) * 0.3;
      const thetaCon = Math.random() * Math.PI * 2;
      const phiCon = Math.acos(Math.random() * 2 - 1);
      condensePos[i3] = rCon * Math.sin(phiCon) * Math.cos(thetaCon);
      condensePos[i3 + 1] = rCon * Math.sin(phiCon) * Math.sin(thetaCon);
      condensePos[i3 + 2] = rCon * Math.cos(phiCon);
    }

    return { treePos, explodePos, condensePos, colors, sizeScale };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(particles.treePos), 3));
    geometry.setAttribute('treePos', new THREE.BufferAttribute(new Float32Array(particles.treePos), 3));
    geometry.setAttribute('explodePos', new THREE.BufferAttribute(particles.explodePos, 3));
    geometry.setAttribute('condensePos', new THREE.BufferAttribute(particles.condensePos, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(particles.colors), 3));
    geometry.setAttribute('sizeScale', new THREE.BufferAttribute(particles.sizeScale, 1));

    const spriteTexture = createParticleSpriteTexture();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTransition: { value: 0 },
        uSpriteMap: { value: spriteTexture },
        uRgbBoost: { value: 1.32 },
      },
      vertexShader: `
        attribute vec3 treePos;
        attribute vec3 explodePos;
        attribute vec3 condensePos;
        attribute vec3 color;
        attribute float sizeScale;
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
          
          targetPos.x += sin(uTime * 0.5 + treePos.y * 2.0) * 0.05;
          targetPos.z += cos(uTime * 0.5 + treePos.x * 2.0) * 0.05;

          vec4 mvPosition = modelViewMatrix * vec4(targetPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          float base = 5.0;
          if (uTransition > 0.5) {
            base = mix(5.0, 2.5, (uTransition - 0.5) * 2.0);
          }
          float ps = base * sizeScale * (285.0 / -mvPosition.z);
          gl_PointSize = min(340.0, max(1.2, ps));
          
          vAlpha = 0.8 + 0.2 * sin(uTime * 2.0 + position.x);
        }
      `,
      fragmentShader: `
        uniform sampler2D uSpriteMap;
        uniform float uRgbBoost;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSpriteMap, gl_PointCoord);
          if (tex.a < 0.002) discard;

          float dist = distance(gl_PointCoord, vec2(0.5));
          float rim = 1.0 - smoothstep(0.42, 0.5, dist);

          float glow = 1.0 - (dist * 2.0);
          float alpha = vAlpha * tex.a * glow * rim;
          vec3 rgb = vColor * tex.rgb * uRgbBoost;
          gl_FragColor = vec4(rgb, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);
    pointsRef.current = points;
    materialRef.current = material;

    const starGeometry = new THREE.BufferGeometry();
    const BG_STARS = 1600;
    const starPositions = new Float32Array(BG_STARS * 3);
    for (let i = 0; i < BG_STARS; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 50;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 50;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.034,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(scene, camera);
    renderPass.clearColor = new THREE.Color(0x08080a);
    renderPass.clearAlpha = 1;

    const bloomRes = new THREE.Vector2(window.innerWidth, window.innerHeight);
    const bloomPass = new UnrealBloomPass(bloomRes, 0.92, 0.36, 0.085);
    bloomPass.renderToScreen = true;

    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const animate = (time: number) => {
      const t = time * 0.001;

      if (materialRef.current) {
        materialRef.current.uniforms.uTime.value = t;

        let targetT = 0;
        const currentGesture = gestureRef.current;
        if (currentGesture === 'OPEN') targetT = 1;
        else if (currentGesture === 'CLOSED') targetT = -1;

        transitionRef.current += (targetT - transitionRef.current) * 0.05;
        materialRef.current.uniforms.uTransition.value = transitionRef.current;
      }

      if (pointsRef.current) {
        pointsRef.current.rotation.y = t * 0.1;
      }
      stars.rotation.y = t * 0.02;

      composer.render();
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(requestRef.current);
      scene.remove(points);
      scene.remove(stars);
      geometry.dispose();
      material.dispose();
      spriteTexture.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      bloomPass.dispose();
      composer.dispose();
      if (containerRef.current?.contains(renderer.domElement)) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [particles, scene, camera, renderer]);

  return <div ref={containerRef} className="fixed inset-0 w-full h-full bg-[#08080a]" />;
};
