'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useAppStore, type Note } from '@/lib/store';

const COLOR_MAP: Record<string, number> = {
  default: 0x7ab896,
  green: 0x4ade80,
  blue: 0x8aa7ff,
  purple: 0xa682ff,
  red: 0xf87171,
  yellow: 0xfbbf24,
  cyan: 0x22d3ee,
  pink: 0xf472b6,
};

interface SpiderWebGraphProps {
  onNoteSelect?: (noteId: string) => void;
}

// Load external script helper
const loadScript = (src: string): Promise<void> =>
  new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });

export default function SpiderWebGraph({ onNoteSelect }: SpiderWebGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const notes = useAppStore((s) => s.notes);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const selectNote = useAppStore((s) => s.selectNote);
  const notesRef = useRef<Note[]>(notes);
  const activeRef = useRef<string | null>(activeNoteId);

  const [arMode, setArMode] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const [arLoading, setArLoading] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const arModeRef = useRef(false);

  useEffect(() => { notesRef.current = notes; }, [notes]);
  useEffect(() => { activeRef.current = activeNoteId; }, [activeNoteId]);
  useEffect(() => { arModeRef.current = arMode; }, [arMode]);

  const handleNoteSelect = useCallback((noteId: string) => {
    selectNote(noteId);
    onNoteSelect?.(noteId);
  }, [selectNote, onNoteSelect]);

  const toggleAR = useCallback(() => {
    if (arMode) {
      setArMode(false);
      setHandDetected(false);
      setArLoading(false);
      setArError(null);
    } else {
      setArLoading(true);
      setArError(null);
      setArMode(true);
    }
  }, [arMode]);

  useEffect(() => {
    if (!containerRef.current) return;
    let destroyed = false;

    const initScene = async () => {
      const THREE = await import('three');

      const container = containerRef.current!;
      const width = container.clientWidth;
      const height = container.clientHeight;

      // ===== SCENE =====
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x050a07, 0.006);

      // Camera
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
      camera.position.set(0, 0, 35);

      // Renderer — transparent for AR mode
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x050a07, 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      renderer.domElement.style.position = 'absolute';
      renderer.domElement.style.zIndex = '2';
      container.appendChild(renderer.domElement);

      // ===== LIGHTS =====
      const ambientLight = new THREE.AmbientLight(0x112211, 0.5);
      scene.add(ambientLight);

      const mainLight = new THREE.PointLight(0x7ab896, 3, 80);
      mainLight.position.set(0, 0, 25);
      scene.add(mainLight);

      const blueLight = new THREE.PointLight(0x8aa7ff, 2, 60);
      blueLight.position.set(-20, 15, 15);
      scene.add(blueLight);

      const purpleLight = new THREE.PointLight(0xa682ff, 1.5, 50);
      purpleLight.position.set(20, -10, 20);
      scene.add(purpleLight);

      const rimLight = new THREE.DirectionalLight(0x448866, 0.5);
      rimLight.position.set(0, 10, -10);
      scene.add(rimLight);

      // ===== WEB GROUP =====
      const webGroup = new THREE.Group();
      scene.add(webGroup);

      // ===== THIN BEAUTIFUL SPIDER WEB =====
      const RADIAL_COUNT = 20;
      const RING_COUNT = 14;
      const WEB_RADIUS = 20;
      const CENTER = new THREE.Vector3(0, 0, 0);
      const webPositions: THREE.Vector3[][] = [];

      // Silk material — thin, translucent, with subtle glow
      const radialSilkMat = new THREE.MeshStandardMaterial({
        color: 0xccddee,
        emissive: 0x446655,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.5,
        metalness: 0.05,
        roughness: 0.85,
      });

      const ringSilkMat = new THREE.MeshStandardMaterial({
        color: 0xbbccdd,
        emissive: 0x334455,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.35,
        metalness: 0.05,
        roughness: 0.9,
      });

      // Glow materials for shimmer halo
      const radialGlowMat = new THREE.MeshBasicMaterial({
        color: 0x88ccaa,
        transparent: true,
        opacity: 0.04,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const ringGlowMat = new THREE.MeshBasicMaterial({
        color: 0x77bbaa,
        transparent: true,
        opacity: 0.03,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      // --- Frame threads (outer border — slightly thicker) ---
      const framePoints: THREE.Vector3[] = [];
      const frameSegmentCount = RADIAL_COUNT * 3;
      for (let s = 0; s <= frameSegmentCount; s++) {
        const idx = s % frameSegmentCount;
        const angle = (idx / frameSegmentCount) * Math.PI * 2;
        const r = WEB_RADIUS + 0.5 + Math.sin(angle * 3) * 0.3;
        framePoints.push(new THREE.Vector3(
          Math.cos(angle) * r,
          Math.sin(angle) * r,
          (Math.random() - 0.5) * 0.3
        ));
      }
      const frameCurve = new THREE.CatmullRomCurve3(framePoints, true);
      const frameGeom = new THREE.TubeGeometry(frameCurve, 80, 0.015, 4, true);
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xaacccc,
        emissive: 0x335544,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.6,
        metalness: 0.1,
        roughness: 0.8,
      });
      webGroup.add(new THREE.Mesh(frameGeom, frameMat));

      // --- Radial threads (thin silk from center to frame) ---
      for (let r = 0; r < RADIAL_COUNT; r++) {
        const angle = (r / RADIAL_COUNT) * Math.PI * 2;
        const ringPositions: THREE.Vector3[] = [];

        for (let ring = 0; ring <= RING_COUNT; ring++) {
          const t = ring / RING_COUNT;
          const radius = t * WEB_RADIUS;
          const sag = -Math.sin(t * Math.PI) * 1.8 * (1 - t * 0.3);
          const jitter = ring > 0 ? (Math.random() - 0.5) * 0.4 : 0;
          const z = sag + jitter;
          ringPositions.push(new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            z
          ));
        }
        webPositions.push(ringPositions);

        // Main silk thread
        const curve = new THREE.CatmullRomCurve3(ringPositions);
        const tubeGeom = new THREE.TubeGeometry(curve, 32, 0.010, 4, false);
        webGroup.add(new THREE.Mesh(tubeGeom, radialSilkMat));

        // Glow halo
        const glowGeom = new THREE.TubeGeometry(curve, 32, 0.028, 4, false);
        webGroup.add(new THREE.Mesh(glowGeom, radialGlowMat));
      }

      // --- Concentric rings with spiral segments ---
      for (let ring = 1; ring <= RING_COUNT; ring++) {
        const radius = (ring / RING_COUNT) * WEB_RADIUS;
        const ringPoints: THREE.Vector3[] = [];
        const segmentCount = RADIAL_COUNT * 4;

        for (let s = 0; s <= segmentCount; s++) {
          const idx = s % segmentCount;
          const angle = (idx / segmentCount) * Math.PI * 2;
          const spiralOffset = (ring % 2 === 0 ? 0.2 : -0.2) * (s / segmentCount);
          const actualRadius = radius + spiralOffset;
          const sag = -Math.sin((ring / RING_COUNT) * Math.PI) * 1.8 * (1 - (ring / RING_COUNT) * 0.3);
          const jitter = (Math.random() - 0.5) * 0.3;
          const z = sag + jitter;
          ringPoints.push(new THREE.Vector3(
            Math.cos(angle) * actualRadius,
            Math.sin(angle) * actualRadius,
            z
          ));
        }

        const curve = new THREE.CatmullRomCurve3(ringPoints, true);
        const tubeRadius = 0.004 + (ring / RING_COUNT) * 0.004; // inner rings thinner
        const tubeGeom = new THREE.TubeGeometry(curve, 64, tubeRadius, 4, true);
        const opacity = 0.12 + (ring / RING_COUNT) * 0.23;
        const mat = ringSilkMat.clone();
        mat.opacity = opacity;
        webGroup.add(new THREE.Mesh(tubeGeom, mat));

        // Glow halo for rings
        const glowGeom = new THREE.TubeGeometry(curve, 64, tubeRadius + 0.016, 4, true);
        const gMat = ringGlowMat.clone();
        gMat.opacity = 0.02 + (ring / RING_COUNT) * 0.02;
        webGroup.add(new THREE.Mesh(glowGeom, gMat));
      }

      // --- Spiral capture threads (the sticky spiral) ---
      const spiralTurns = 60;
      const spiralPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= spiralTurns * 10; i++) {
        const t = i / (spiralTurns * 10);
        const angle = t * Math.PI * 2 * spiralTurns;
        const radius = 2 + t * (WEB_RADIUS - 2.5);
        const sag = -Math.sin(t * Math.PI) * 1.5 * (1 - t * 0.3);
        spiralPoints.push(new THREE.Vector3(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          sag + (Math.random() - 0.5) * 0.15
        ));
      }
      const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
      const spiralGeom = new THREE.TubeGeometry(spiralCurve, 200, 0.003, 3, false);
      const spiralMat = new THREE.MeshStandardMaterial({
        color: 0xaaddcc,
        emissive: 0x224433,
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.12,
        metalness: 0.0,
        roughness: 0.95,
      });
      webGroup.add(new THREE.Mesh(spiralGeom, spiralMat));

      // ===== DEWDROPS =====
      const dewdropGroup = new THREE.Group();
      webGroup.add(dewdropGroup);
      const dewdrops: { mesh: THREE.Mesh; basePos: THREE.Vector3; phase: number }[] = [];

      for (let r = 0; r < RADIAL_COUNT; r++) {
        for (let ring = 1; ring <= RING_COUNT; ring++) {
          if (Math.random() > 0.25) continue;
          const pos = webPositions[r]?.[ring];
          if (!pos) continue;

          const dropGeom = new THREE.SphereGeometry(0.12 + Math.random() * 0.08, 10, 10);
          const dropMat = new THREE.MeshPhysicalMaterial({
            color: 0xaadddd,
            emissive: 0x446655,
            emissiveIntensity: 0.2,
            transparent: true,
            opacity: 0.7,
            metalness: 0.0,
            roughness: 0.1,
            transmission: 0.6,
            thickness: 0.3,
            ior: 1.33,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
          });
          const drop = new THREE.Mesh(dropGeom, dropMat);
          drop.position.copy(pos);
          dewdropGroup.add(drop);
          dewdrops.push({ mesh: drop, basePos: pos.clone(), phase: Math.random() * Math.PI * 2 });

          if (Math.random() > 0.7) {
            const tinyGeom = new THREE.SphereGeometry(0.04, 6, 6);
            const tinyMat = new THREE.MeshPhysicalMaterial({
              color: 0xccffee, emissive: 0x335544, emissiveIntensity: 0.15,
              transparent: true, opacity: 0.55, metalness: 0.0, roughness: 0.05, transmission: 0.7, ior: 1.33,
            });
            const tiny = new THREE.Mesh(tinyGeom, tinyMat);
            tiny.position.set(
              pos.x + (Math.random() - 0.5) * 0.4,
              pos.y + (Math.random() - 0.5) * 0.4,
              pos.z + (Math.random() - 0.5) * 0.2
            );
            dewdropGroup.add(tiny);
          }
        }
      }

      // ===== 3D SPIDER MODEL =====
      const spiderGroup = new THREE.Group();
      webGroup.add(spiderGroup);

      const cephGeom = new THREE.SphereGeometry(0.45, 16, 16);
      cephGeom.scale(1, 0.65, 1.05);
      const cephMat = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a, emissive: 0x112211, emissiveIntensity: 0.3, metalness: 0.4, roughness: 0.5,
      });
      spiderGroup.add(new THREE.Mesh(cephGeom, cephMat));

      const abdGeom = new THREE.SphereGeometry(0.65, 16, 16);
      abdGeom.scale(1, 0.7, 1.15);
      const abdMat = new THREE.MeshStandardMaterial({
        color: 0x222222, emissive: 0x1a331a, emissiveIntensity: 0.25, metalness: 0.3, roughness: 0.6,
      });
      const abdomen = new THREE.Mesh(abdGeom, abdMat);
      abdomen.position.set(0, -1.0, 0.1);
      spiderGroup.add(abdomen);

      const patternGeom = new THREE.SphereGeometry(0.4, 12, 12);
      patternGeom.scale(0.8, 0.45, 0.18);
      const patternMat = new THREE.MeshStandardMaterial({
        color: 0x7ab896, emissive: 0x7ab896, emissiveIntensity: 0.6, transparent: true, opacity: 0.7,
      });
      const pattern = new THREE.Mesh(patternGeom, patternMat);
      pattern.position.set(0, -1.0, 0.6);
      spiderGroup.add(pattern);

      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xff3300, emissive: 0xff2200, emissiveIntensity: 1.5,
      });
      const bigEyeGeom = new THREE.SphereGeometry(0.08, 8, 8);
      [-0.15, 0.15].forEach(x => {
        const eye = new THREE.Mesh(bigEyeGeom, eyeMat);
        eye.position.set(x, 0.25, 0.42);
        spiderGroup.add(eye);
      });
      const smallEyeGeom = new THREE.SphereGeometry(0.05, 6, 6);
      [[-0.26, 0.16], [0.26, 0.16], [-0.22, 0.3], [0.22, 0.3]].forEach(([x, y]) => {
        const eye = new THREE.Mesh(smallEyeGeom, eyeMat);
        eye.position.set(x, y, 0.4);
        spiderGroup.add(eye);
      });

      const fangMat = new THREE.MeshStandardMaterial({
        color: 0x331100, emissive: 0x442200, emissiveIntensity: 0.3, metalness: 0.6, roughness: 0.3,
      });
      [-0.1, 0.1].forEach(x => {
        const fangGeom = new THREE.ConeGeometry(0.04, 0.3, 6);
        const fang = new THREE.Mesh(fangGeom, fangMat);
        fang.position.set(x, 0.38, 0.35);
        fang.rotation.x = Math.PI * 0.15;
        spiderGroup.add(fang);
      });

      const legMat = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a, emissive: 0x0a1a0a, emissiveIntensity: 0.2, metalness: 0.3, roughness: 0.5,
      });
      const legPairs = [
        { angle: -0.5, length: 2.2 },
        { angle: -0.25, length: 2.6 },
        { angle: 0.05, length: 2.8 },
        { angle: 0.35, length: 2.4 },
      ];
      const spiderLegs: { joints: THREE.Mesh[]; baseAngle: number }[] = [];

      legPairs.forEach((pair) => {
        [-1, 1].forEach(side => {
          const legGroupEl = new THREE.Group();
          const joints: THREE.Mesh[] = [];

          const coxaLen = pair.length * 0.3;
          const coxaGeom = new THREE.CylinderGeometry(0.04, 0.035, coxaLen, 5);
          const coxa = new THREE.Mesh(coxaGeom, legMat);
          coxa.position.set(0, coxaLen / 2, 0);
          legGroupEl.add(coxa);
          joints.push(coxa);

          const femurLen = pair.length * 0.4;
          const femurGeom = new THREE.CylinderGeometry(0.035, 0.025, femurLen, 5);
          const femur = new THREE.Mesh(femurGeom, legMat);
          femur.position.set(side * 0.45, -femurLen / 2 + coxaLen * 0.3, 0);
          legGroupEl.add(femur);
          joints.push(femur);

          const tibiaLen = pair.length * 0.35;
          const tibiaGeom = new THREE.CylinderGeometry(0.025, 0.012, tibiaLen, 5);
          const tibia = new THREE.Mesh(tibiaGeom, legMat);
          tibia.position.set(side * 0.9, -tibiaLen / 2 - femurLen * 0.3, 0);
          legGroupEl.add(tibia);
          joints.push(tibia);

          const angle = pair.angle * side;
          legGroupEl.position.set(side * 0.3, -0.08, 0);
          legGroupEl.rotation.z = angle + (side * Math.PI / 3.5);
          legGroupEl.rotation.y = side * 0.3;

          spiderGroup.add(legGroupEl);
          spiderLegs.push({ joints, baseAngle: angle });
        });
      });

      const palpMat = new THREE.MeshStandardMaterial({
        color: 0x2a2a2a, emissive: 0x112211, emissiveIntensity: 0.2,
      });
      [-0.16, 0.16].forEach(x => {
        const palpGeom = new THREE.CylinderGeometry(0.03, 0.02, 0.4, 5);
        const palp = new THREE.Mesh(palpGeom, palpMat);
        palp.position.set(x, 0.3, 0.28);
        palp.rotation.z = x > 0 ? -0.4 : 0.4;
        spiderGroup.add(palp);
      });

      const auraGeom = new THREE.SphereGeometry(1.8, 16, 16);
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0x7ab896, transparent: true, opacity: 0.05, side: THREE.BackSide,
      });
      const aura = new THREE.Mesh(auraGeom, auraMat);
      spiderGroup.add(aura);

      spiderGroup.scale.setScalar(1.0);

      // Spider animation state
      let spiderT = 0;
      let spiderRadial = 0;
      let spiderRing = 2;
      let spiderMoving = false;
      let spiderDirection = new THREE.Vector3(1, 0, 0);
      let spiderWalkPhase = 0;

      // ===== HAND CURSOR =====
      const cursorGeom = new THREE.SphereGeometry(0.35, 16, 16);
      const cursorMat = new THREE.MeshBasicMaterial({
        color: 0x7ab896, transparent: true, opacity: 0.25,
      });
      const handCursor = new THREE.Mesh(cursorGeom, cursorMat);
      handCursor.visible = false;
      scene.add(handCursor);

      const cursorRingGeom = new THREE.RingGeometry(0.5, 0.65, 24);
      const cursorRingMat = new THREE.MeshBasicMaterial({
        color: 0x7ab896, transparent: true, opacity: 0.15, side: THREE.DoubleSide,
      });
      const cursorRing = new THREE.Mesh(cursorRingGeom, cursorRingMat);
      cursorRing.visible = false;
      scene.add(cursorRing);

      // ===== NOTE NODES =====
      const nodeGroup = new THREE.Group();
      webGroup.add(nodeGroup);
      const nodeSpheres: { mesh: THREE.Mesh; noteId: string; glowMesh: THREE.Mesh; ringMesh: THREE.Mesh; label: THREE.Sprite }[] = [];

      const connectionGroup = new THREE.Group();
      webGroup.add(connectionGroup);

      // ===== PARTICLES =====
      const particleCount = 250;
      const particleGeometry = new THREE.BufferGeometry();
      const particlePositions = new Float32Array(particleCount * 3);
      const particleSpeeds: number[] = [];
      for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] = (Math.random() - 0.5) * 50;
        particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 50;
        particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 25;
        particleSpeeds.push(0.003 + Math.random() * 0.008);
      }
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
      const particleMaterial = new THREE.PointsMaterial({
        color: 0x7ab896, size: 0.1, transparent: true, opacity: 0.35,
        blending: THREE.AdditiveBlending, sizeAttenuation: true,
      });
      const particles = new THREE.Points(particleGeometry, particleMaterial);
      scene.add(particles);

      // ===== SILK TRAIL =====
      const silkTrail: THREE.Vector3[] = [];
      const maxSilkPoints = 200;
      let silkGeometry = new THREE.BufferGeometry();
      const silkMaterial = new THREE.LineBasicMaterial({
        color: 0xaaddbb, transparent: true, opacity: 0.12,
      });
      const silkLine = new THREE.Line(silkGeometry, silkMaterial);
      webGroup.add(silkLine);

      // ===== CENTER HUB =====
      const hubGeom = new THREE.SphereGeometry(0.4, 16, 16);
      const hubMat = new THREE.MeshStandardMaterial({
        color: 0x7ab896, emissive: 0x7ab896, emissiveIntensity: 0.8, transparent: true, opacity: 0.35,
      });
      const hub = new THREE.Mesh(hubGeom, hubMat);
      webGroup.add(hub);

      // ===== REBUILD NOTE NODES =====
      const rebuildNodes = () => {
        while (nodeGroup.children.length > 0) nodeGroup.remove(nodeGroup.children[0]);
        nodeSpheres.length = 0;

        const currentNotes = notesRef.current;
        currentNotes.forEach((note, i) => {
          const radialIdx = i % RADIAL_COUNT;
          const ringIdx = 1 + Math.floor(i / RADIAL_COUNT);
          const angle = (radialIdx / RADIAL_COUNT) * Math.PI * 2;
          const radius = ringIdx <= RING_COUNT
            ? (ringIdx / RING_COUNT) * WEB_RADIUS
            : WEB_RADIUS + (ringIdx - RING_COUNT) * 3;
          const sag = ringIdx <= RING_COUNT
            ? -Math.sin((ringIdx / RING_COUNT) * Math.PI) * 1.8 * (1 - (ringIdx / RING_COUNT) * 0.3)
            : 0;
          const z = sag + (Math.random() - 0.5) * 0.4;

          const nodeColor = COLOR_MAP[note.colorTag] || COLOR_MAP.default;
          const pos = new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, z);

          const glowGeom = new THREE.SphereGeometry(1.5, 16, 16);
          const glowMat = new THREE.MeshBasicMaterial({ color: nodeColor, transparent: true, opacity: 0.07 });
          const glowMesh = new THREE.Mesh(glowGeom, glowMat);
          glowMesh.position.copy(pos);
          nodeGroup.add(glowMesh);

          const ringGeom = new THREE.RingGeometry(0.7, 0.85, 24);
          const ringMat = new THREE.MeshBasicMaterial({
            color: nodeColor, transparent: true, opacity: 0.25, side: THREE.DoubleSide,
          });
          const ringMesh = new THREE.Mesh(ringGeom, ringMat);
          ringMesh.position.copy(pos);
          ringMesh.lookAt(camera.position);
          nodeGroup.add(ringMesh);

          const sphereGeom = new THREE.SphereGeometry(0.5, 20, 20);
          const sphereMat = new THREE.MeshPhysicalMaterial({
            color: nodeColor, emissive: nodeColor, emissiveIntensity: 0.6,
            metalness: 0.4, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2,
          });
          const sphere = new THREE.Mesh(sphereGeom, sphereMat);
          sphere.position.copy(pos);
          nodeGroup.add(sphere);

          const canvas = document.createElement('canvas');
          canvas.width = 256;
          canvas.height = 64;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = 'transparent';
          ctx.fillRect(0, 0, 256, 64);
          ctx.font = 'bold 22px Inter, system-ui, sans-serif';
          ctx.fillStyle = '#f0ede8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const title = note.title.length > 16 ? note.title.substring(0, 16) + '...' : note.title;
          ctx.fillText(title, 128, 32);

          const texture = new THREE.CanvasTexture(canvas);
          texture.needsUpdate = true;
          const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.9 });
          const label = new THREE.Sprite(spriteMat);
          label.position.copy(pos);
          label.position.y += 1.3;
          label.scale.set(4, 1, 1);
          nodeGroup.add(label);

          nodeSpheres.push({ mesh: sphere, noteId: note.id, glowMesh, ringMesh, label });
        });
      };
      rebuildNodes();

      const rebuildConnections = () => {
        while (connectionGroup.children.length > 0) connectionGroup.remove(connectionGroup.children[0]);
        for (let i = 0; i < nodeSpheres.length; i++) {
          for (let j = i + 1; j < nodeSpheres.length; j++) {
            const dist = nodeSpheres[i].mesh.position.distanceTo(nodeSpheres[j].mesh.position);
            if (dist > WEB_RADIUS * 1.2 || Math.random() > 0.4) continue;
            const posA = nodeSpheres[i].mesh.position;
            const posB = nodeSpheres[j].mesh.position;
            const mid = new THREE.Vector3().lerpVectors(posA, posB, 0.5);
            mid.z += (Math.random() - 0.5) * 2;
            const curve = new THREE.QuadraticBezierCurve3(posA, mid, posB);
            const points = curve.getPoints(20);
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({
              color: 0x7ab896, transparent: true, opacity: 0.06 + Math.random() * 0.06,
            });
            connectionGroup.add(new THREE.Line(geometry, material));
          }
        }
      };
      rebuildConnections();

      // ===== HAND TRACKING =====
      let handPosition: THREE.Vector3 | null = null;
      let isPinching = false;
      let prevPinchState = false;
      let mediapipeHands: any = null;
      let webcamStream: MediaStream | null = null;
      let handTrackingActive = false;

      const startHandTracking = async () => {
        if (handTrackingActive) return;
        try {
          // Load MediaPipe from CDN
          await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js');
          await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js');

          const win = window as any;
          if (!win.Hands) {
            setArError('MediaPipe не загружен');
            setArLoading(false);
            return;
          }

          mediapipeHands = new win.Hands({
            locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
          });

          mediapipeHands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5,
          });

          mediapipeHands.onResults((results: any) => {
            if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
              const landmarks = results.multiHandLandmarks[0];
              const indexTip = landmarks[8];

              // Map to 3D (mirrored for selfie)
              handPosition = new THREE.Vector3(
                (0.5 - indexTip.x) * WEB_RADIUS * 2,
                (0.5 - indexTip.y) * WEB_RADIUS * 2,
                indexTip.z * -8
              );

              // Pinch detection
              const thumbTip = landmarks[4];
              const pinchDist = Math.sqrt(
                Math.pow(indexTip.x - thumbTip.x, 2) +
                Math.pow(indexTip.y - thumbTip.y, 2) +
                Math.pow(indexTip.z - thumbTip.z, 2)
              );
              isPinching = pinchDist < 0.06;

              if (isPinching && !prevPinchState) {
                // Pinch started — select nearest node
                let nearestNode: typeof nodeSpheres[number] | null = null;
                let nearestDist = Infinity;
                nodeSpheres.forEach(ns => {
                  const d = ns.mesh.position.distanceTo(handPosition!);
                  if (d < nearestDist && d < 5) {
                    nearestDist = d;
                    nearestNode = ns;
                  }
                });
                if (nearestNode) {
                  handleNoteSelect(nearestNode.noteId);
                }
              }
              prevPinchState = isPinching;
              setHandDetected(true);
            } else {
              handPosition = null;
              isPinching = false;
              prevPinchState = false;
              setHandDetected(false);
            }
          });

          // Start webcam
          const video = videoRef.current;
          if (!video) return;

          webcamStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          });
          video.srcObject = webcamStream;
          await video.play();

          handTrackingActive = true;
          setArLoading(false);
        } catch (err: any) {
          console.warn('Hand tracking error:', err);
          setArError(err?.message || 'Ошибка доступа к камере');
          setArLoading(false);
          setArMode(false);
        }
      };

      const stopHandTracking = () => {
        handTrackingActive = false;
        handPosition = null;
        isPinching = false;
        prevPinchState = false;
        setHandDetected(false);

        if (webcamStream) {
          webcamStream.getTracks().forEach((t: MediaStreamTrack) => t.stop());
          webcamStream = null;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        if (mediapipeHands) {
          mediapipeHands.close();
          mediapipeHands = null;
        }
      };

      // Watch AR mode changes
      let lastArMode = false;
      const checkArMode = () => {
        const current = arModeRef.current;
        if (current && !lastArMode) {
          startHandTracking();
        } else if (!current && lastArMode) {
          stopHandTracking();
        }
        lastArMode = current;
      };

      // ===== MOUSE INTERACTION =====
      let mouseX = 0;
      let mouseY = 0;
      let isDragging = false;
      let prevMouseX = 0;
      let prevMouseY = 0;
      let rotationY = 0;
      let rotationX = 0;
      let dragDistance = 0;
      let hoveredNode: typeof nodeSpheres[number] | null = null;

      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const onMouseDown = (e: MouseEvent) => {
        isDragging = true;
        dragDistance = 0;
        prevMouseX = e.clientX;
        prevMouseY = e.clientY;
      };

      const onMouseMove = (e: MouseEvent) => {
        mouseX = (e.clientX / width) * 2 - 1;
        mouseY = (e.clientY / height) * 2 - 1;
        if (isDragging) {
          const dx = e.clientX - prevMouseX;
          const dy = e.clientY - prevMouseY;
          dragDistance += Math.abs(dx) + Math.abs(dy);
          rotationY += dx * 0.005;
          rotationX += dy * 0.005;
          rotationX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, rotationX));
          prevMouseX = e.clientX;
          prevMouseY = e.clientY;
        }

        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(nodeSpheres.map(n => n.mesh));
        if (intersects.length > 0) {
          const hit = nodeSpheres.find(n => n.mesh === intersects[0].object);
          if (hit !== hoveredNode) {
            hoveredNode = hit;
            renderer.domElement.style.cursor = 'pointer';
          }
        } else if (hoveredNode) {
          hoveredNode = null;
          renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
        }
      };

      const onMouseUp = () => {
        isDragging = false;
        renderer.domElement.style.cursor = hoveredNode ? 'pointer' : 'grab';
      };

      const onWheel = (e: WheelEvent) => {
        camera.position.z += e.deltaY * 0.02;
        camera.position.z = Math.max(12, Math.min(55, camera.position.z));
      };

      const onClick = (e: MouseEvent) => {
        if (dragDistance > 5) return;
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(nodeSpheres.map(n => n.mesh));
        if (intersects.length > 0) {
          const hit = nodeSpheres.find(n => n.mesh === intersects[0].object);
          if (hit) {
            handleNoteSelect(hit.noteId);
            spiderMoving = true;
            spiderDirection.subVectors(hit.mesh.position, spiderGroup.position).normalize();
          }
        }
      };

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 1) {
          isDragging = true;
          dragDistance = 0;
          prevMouseX = e.touches[0].clientX;
          prevMouseY = e.touches[0].clientY;
        }
      };
      const onTouchMove = (e: TouchEvent) => {
        if (e.touches.length === 1 && isDragging) {
          const dx = e.touches[0].clientX - prevMouseX;
          const dy = e.touches[0].clientY - prevMouseY;
          dragDistance += Math.abs(dx) + Math.abs(dy);
          rotationY += dx * 0.005;
          rotationX += dy * 0.005;
          rotationX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, rotationX));
          prevMouseX = e.touches[0].clientX;
          prevMouseY = e.touches[0].clientY;
        }
      };
      const onTouchEnd = () => { isDragging = false; };

      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.addEventListener('mousedown', onMouseDown);
      renderer.domElement.addEventListener('mousemove', onMouseMove);
      renderer.domElement.addEventListener('mouseup', onMouseUp);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
      renderer.domElement.addEventListener('click', onClick);
      renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
      renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
      renderer.domElement.addEventListener('touchend', onTouchEnd);

      // ===== ANIMATION LOOP =====
      const clock = new THREE.Clock();
      let animFrameId: number;
      let handProcessTimer = 0;

      const animate = () => {
        if (destroyed) return;
        animFrameId = requestAnimationFrame(animate);

        const elapsed = clock.getElapsedTime();
        const delta = clock.getDelta();

        // Check AR mode changes
        checkArMode();

        // Update renderer clear color based on AR mode
        if (arModeRef.current) {
          renderer.setClearColor(0x000000, 0);
          scene.fog = null;
        } else {
          renderer.setClearColor(0x050a07, 1);
          if (!scene.fog) scene.fog = new THREE.FogExp2(0x050a07, 0.006);
        }

        // Process hand tracking frames (~15fps)
        if (handTrackingActive && mediapipeHands && videoRef.current && videoRef.current.readyState >= 2) {
          handProcessTimer += delta;
          if (handProcessTimer > 0.066) {
            mediapipeHands.send({ image: videoRef.current });
            handProcessTimer = 0;
          }
        }

        // Slow auto rotation (less when hand is active)
        if (!isDragging && !handPosition) {
          rotationY += 0.001;
        }

        webGroup.rotation.y = rotationY;
        webGroup.rotation.x = rotationX;

        // Web vibration when hand is near
        if (handPosition) {
          const distFromCenter = handPosition.length();
          const vibrationIntensity = Math.max(0, 1 - distFromCenter / WEB_RADIUS) * 0.003;
          webGroup.rotation.x += (Math.random() - 0.5) * vibrationIntensity;
          webGroup.rotation.y += (Math.random() - 0.5) * vibrationIntensity;
        }

        // === SPIDER MOVEMENT ===
        spiderWalkPhase += 0.08;

        if (handPosition) {
          // Spider follows hand
          const targetPos = handPosition.clone();
          spiderGroup.position.lerp(targetPos, 0.06);
          const moveDir = new THREE.Vector3().subVectors(targetPos, spiderGroup.position);
          if (moveDir.length() > 0.1) {
            const angle = Math.atan2(moveDir.y, moveDir.x);
            spiderGroup.rotation.z += (angle + Math.PI / 2 - spiderGroup.rotation.z) * 0.06;
          }
          spiderWalkPhase += 0.07; // faster walk when following hand

          // Hand cursor
          handCursor.visible = true;
          handCursor.position.copy(handPosition);
          handCursor.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.2);
          cursorMat.opacity = 0.2 + Math.sin(elapsed * 3) * 0.08;

          cursorRing.visible = true;
          cursorRing.position.copy(handPosition);
          cursorRing.lookAt(camera.position);
          cursorRing.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.3);
          cursorRing.rotation.z = elapsed * 0.5;
          cursorRingMat.opacity = isPinching ? 0.4 : 0.12;

          // Spider eyes glow brighter when tracking hand
          eyeMat.emissiveIntensity = 2.0 + Math.sin(elapsed * 5) * 0.5;
          auraMat.opacity = 0.08 + Math.sin(elapsed * 2) * 0.04;
        } else {
          handCursor.visible = false;
          cursorRing.visible = false;
          eyeMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3) * 0.4;
          auraMat.opacity = 0.04 + Math.sin(elapsed * 2) * 0.03;

          // Default patrol
          if (spiderMoving) {
            const targetNode = nodeSpheres.find(n => n.noteId === activeRef.current);
            if (targetNode) {
              const target = targetNode.mesh.position;
              const dir = new THREE.Vector3().subVectors(target, spiderGroup.position);
              const dist = dir.length();
              if (dist > 0.5) {
                dir.normalize();
                spiderGroup.position.add(dir.multiplyScalar(0.08));
                const angle = Math.atan2(dir.y, dir.x);
                spiderGroup.rotation.z = angle + Math.PI / 2;
              } else {
                spiderMoving = false;
              }
            } else {
              spiderMoving = false;
            }
          } else {
            spiderT += 0.006;
            if (spiderT >= 1) {
              spiderT = 0;
              spiderRing++;
              if (spiderRing > RING_COUNT) {
                spiderRing = 1;
                spiderRadial = (spiderRadial + 1) % RADIAL_COUNT;
              }
            }
            const posA = webPositions[spiderRadial]?.[spiderRing];
            const posB = webPositions[(spiderRadial + 1) % RADIAL_COUNT]?.[spiderRing];
            if (posA && posB) {
              const target = new THREE.Vector3().lerpVectors(posA, posB, spiderT);
              spiderGroup.position.lerp(target, 0.04);
              const moveDir = new THREE.Vector3().subVectors(posB, posA).normalize();
              const angle = Math.atan2(moveDir.y, moveDir.x);
              spiderGroup.rotation.z += (angle + Math.PI / 2 - spiderGroup.rotation.z) * 0.04;
            }
          }
        }

        // Spider leg animation
        let legIdx = 0;
        for (let i = 0; i < spiderGroup.children.length; i++) {
          const child = spiderGroup.children[i];
          if (child instanceof THREE.Group && child.children.length >= 3) {
            const phase = spiderWalkPhase + legIdx * 0.4;
            child.rotation.x = Math.sin(phase) * 0.1;
            child.position.y = -0.08 + Math.sin(phase) * 0.04;
            legIdx++;
          }
        }

        // Spider aura pulse
        aura.scale.setScalar(1 + Math.sin(elapsed * 1.5) * 0.1);

        // Silk trail
        if (spiderGroup.position) {
          silkTrail.push(spiderGroup.position.clone());
          if (silkTrail.length > maxSilkPoints) silkTrail.shift();
          if (silkTrail.length >= 2) {
            const newSilkGeom = new THREE.BufferGeometry().setFromPoints(silkTrail);
            silkLine.geometry.dispose();
            silkLine.geometry = newSilkGeom;
          }
        }

        // === NODE ANIMATIONS ===
        nodeSpheres.forEach((ns, i) => {
          const isActive = ns.noteId === activeRef.current;
          const isHovered = ns === hoveredNode;
          const isNearHand = handPosition ? ns.mesh.position.distanceTo(handPosition) < 4 : false;
          const baseScale = 1 + Math.sin(elapsed * 2 + i * 0.8) * 0.08;
          const hoverScale = isHovered ? 1.3 : 1;
          const activeScale = isActive ? 1.4 : 1;
          const handScale = isNearHand ? 1.15 : 1;
          const scale = baseScale * hoverScale * activeScale * handScale;

          ns.mesh.scale.setScalar(scale);
          ns.glowMesh.scale.setScalar(scale * 2);
          ns.ringMesh.scale.setScalar(scale * 1.5);
          ns.ringMesh.lookAt(camera.position);

          if (isActive) {
            (ns.mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1.2 + Math.sin(elapsed * 4) * 0.3;
            ns.glowMesh.material.opacity = 0.15 + Math.sin(elapsed * 3) * 0.08;
            ns.ringMesh.material.opacity = 0.5 + Math.sin(elapsed * 3) * 0.2;
            ns.ringMesh.rotation.z = elapsed * 0.5;
          } else {
            (ns.mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity = isNearHand ? 0.8 : (0.4 + Math.sin(elapsed * 1.5 + i) * 0.1);
            ns.glowMesh.material.opacity = isNearHand ? 0.12 : (0.06 + Math.sin(elapsed * 2 + i) * 0.02);
            ns.ringMesh.material.opacity = 0.2;
          }

          if (isHovered && !isActive) {
            (ns.mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.8;
            ns.glowMesh.material.opacity = 0.12;
          }

          ns.label.lookAt(camera.position);
        });

        // === DEWDROP ANIMATIONS ===
        dewdrops.forEach((d, i) => {
          const s = 1 + Math.sin(elapsed * 1.2 + d.phase) * 0.15;
          d.mesh.scale.setScalar(s);
          (d.mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity =
            0.15 + Math.sin(elapsed * 2 + i * 0.5) * 0.1;
        });

        // === PARTICLE ANIMATIONS ===
        const positions = particles.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          positions[i * 3 + 1] += particleSpeeds[i];
          positions[i * 3] += Math.sin(elapsed + i) * 0.002;
          if (positions[i * 3 + 1] > 25) positions[i * 3 + 1] = -25;
        }
        particles.geometry.attributes.position.needsUpdate = true;

        // === HUB PULSE ===
        hub.scale.setScalar(1 + Math.sin(elapsed * 2) * 0.12);
        hubMat.opacity = 0.3 + Math.sin(elapsed * 2) * 0.12;

        // === LIGHT MOVEMENTS ===
        mainLight.position.x = Math.sin(elapsed * 0.3) * 8;
        mainLight.position.y = Math.cos(elapsed * 0.2) * 8;
        mainLight.intensity = 2.5 + Math.sin(elapsed * 1.5) * 0.5;

        blueLight.position.x = -20 + Math.sin(elapsed * 0.15) * 5;
        blueLight.position.y = 15 + Math.cos(elapsed * 0.1) * 5;

        purpleLight.position.x = 20 + Math.cos(elapsed * 0.2) * 5;
        purpleLight.position.y = -10 + Math.sin(elapsed * 0.15) * 5;

        renderer.render(scene, camera);
      };

      animate();

      // ===== RESIZE =====
      const onResize = () => {
        if (!containerRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      // ===== CLEANUP =====
      return () => {
        destroyed = true;
        cancelAnimationFrame(animFrameId);
        stopHandTracking();
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('mousedown', onMouseDown);
        renderer.domElement.removeEventListener('mousemove', onMouseMove);
        renderer.domElement.removeEventListener('mouseup', onMouseUp);
        renderer.domElement.removeEventListener('wheel', onWheel);
        renderer.domElement.removeEventListener('click', onClick);
        renderer.domElement.removeEventListener('touchstart', onTouchStart);
        renderer.domElement.removeEventListener('touchmove', onTouchMove);
        renderer.domElement.removeEventListener('touchend', onTouchEnd);

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
            else obj.material.dispose();
          }
        });

        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      };
    };

    const cleanup = initScene();
    return () => { cleanup.then((fn) => fn?.()); };
  }, [handleNoteSelect]);

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="w-full h-[550px] md:h-[650px] relative rounded-2xl overflow-hidden border border-[#222] cursor-grab active:cursor-grabbing"
        style={{ background: 'radial-gradient(ellipse at center, #0a1510 0%, #050a07 50%, #030503 100%)' }}
      >
        {/* Webcam video — behind canvas */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)', zIndex: 0, display: arMode ? 'block' : 'none' }}
          playsInline
          muted
        />

        {/* Dark overlay for AR effect */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: 'rgba(0,0,0,0.45)',
            zIndex: 1,
            opacity: arMode ? 1 : 0,
            pointerEvents: 'none',
          }}
        />

        {/* Overlay labels */}
        <div className="absolute top-4 left-4 z-10 pointer-events-none">
          <div className="flex items-center gap-2 text-[#7ab896]/80 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-[#7ab896] animate-pulse" />
            AR Паутина
          </div>
        </div>

        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          {/* AR Mode Toggle */}
          <button
            onClick={toggleAR}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-all border ${
              arMode
                ? 'bg-[#7ab896]/20 border-[#7ab896]/40 text-[#7ab896]'
                : 'bg-[#222]/80 border-[#333] text-[#a0a09a] hover:bg-[#333] hover:text-[#f0ede8]'
            } backdrop-blur-sm`}
          >
            {arLoading ? (
              <>⏳ Загрузка...</>
            ) : arMode ? (
              <>🤚 AR Вкл</>
            ) : (
              <>📷 AR Режим</>
            )}
          </button>
        </div>

        {/* Hand tracking status */}
        {arMode && !arLoading && (
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 pointer-events-none">
            <span className={`w-2 h-2 rounded-full ${handDetected ? 'bg-[#7ab896] animate-pulse' : 'bg-[#555]'} transition-colors`} />
            <span className="text-xs font-mono text-[#a0a09a]">
              {handDetected ? 'Рука обнаружена' : 'Наведите руку на камеру'}
            </span>
          </div>
        )}

        {/* AR error */}
        {arError && (
          <div className="absolute bottom-12 left-4 z-10 px-3 py-2 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-mono">
            {arError}
          </div>
        )}

        {/* Pinch hint */}
        {arMode && handDetected && (
          <div className="absolute bottom-4 right-4 z-10 pointer-events-none">
            <span className="text-[10px] font-mono text-[#7ab896]/60 animate-pulse">
              🤏 Щипок — выбор заметки
            </span>
          </div>
        )}

        <div className="absolute top-4 right-28 z-10 pointer-events-none text-[#555] text-[10px] font-mono hidden">
          THREE.js r184
        </div>

        {notes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <div className="text-center">
              <div className="text-4xl mb-3">🕸️</div>
              <p className="text-[#a0a09a] text-lg">Сохраните заметки, чтобы увидеть их на паутине</p>
              <p className="text-[#555] text-sm mt-2">Каждая заметка — светящийся узел в сети</p>
            </div>
          </div>
        )}
      </div>

      {/* Controls hint */}
      <div className="flex items-center justify-center gap-4 mt-3 text-[#555] text-[10px] font-mono flex-wrap">
        {arMode ? (
          <>
            <span>🤚 Рука — управление пауком</span>
            <span className="text-[#333]">|</span>
            <span>🤏 Щипок — выбор заметки</span>
            <span className="text-[#333]">|</span>
            <span>🖐️ Паутина вибрирует от руки</span>
          </>
        ) : (
          <>
            <span>🖱️ Перетаскивание — вращение</span>
            <span className="text-[#333]">|</span>
            <span>🔍 Прокрутка — масштаб</span>
            <span className="text-[#333]">|</span>
            <span>👆 Клик по узлу — выбор заметки</span>
            <span className="text-[#333]">|</span>
            <span>🕷️ Паук патрулирует паутину</span>
          </>
        )}
      </div>
    </div>
  );
}
