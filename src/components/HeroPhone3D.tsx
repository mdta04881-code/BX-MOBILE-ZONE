import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useApp } from '../context/AppContext.tsx';
import { t } from '../lib/i18n.ts';

type FinishId = 'titanium' | 'midnight' | 'cobalt';
type ViewId = 'hero' | 'front' | 'camera';

const FINISH_PALETTE: Record<
  FinishId,
  { frame: number; back: number; ring: number; rimColor: number }
> = {
  titanium: { frame: 0x9aa4b2, back: 0x162033, ring: 0xbfc7d4, rimColor: 0x38bdf8 },
  midnight: { frame: 0x2a3a58, back: 0x0a1326, ring: 0x4b6594, rimColor: 0x818cf8 },
  cobalt: { frame: 0x2b5fb8, back: 0x0c1b3a, ring: 0x60a5fa, rimColor: 0x22d3ee },
};

const VIEW_TARGETS: Record<ViewId, { rotY: number; rotX: number; camZ: number }> = {
  hero: { rotY: -0.42, rotX: 0.14, camZ: 6.2 },
  front: { rotY: 0, rotX: 0.04, camZ: 5.5 },
  camera: { rotY: Math.PI - 0.32, rotX: 0.16, camZ: 5.1 },
};

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  s.moveTo(-hw + radius, -hh);
  s.lineTo(hw - radius, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  s.lineTo(hw, hh - radius);
  s.quadraticCurveTo(hw, hh, hw - radius, hh);
  s.lineTo(-hw + radius, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  s.lineTo(-hw, -hh + radius);
  s.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return s;
}

function createScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1088;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 1088);
  grad.addColorStop(0, '#071127');
  grad.addColorStop(0.55, '#0b1c40');
  grad.addColorStop(1, '#08122b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1088);

  const glow1 = ctx.createRadialGradient(400, 180, 10, 400, 180, 320);
  glow1.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
  glow1.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 512, 1088);

  const glow2 = ctx.createRadialGradient(110, 740, 10, 110, 740, 340);
  glow2.addColorStop(0, 'rgba(139, 92, 246, 0.30)');
  glow2.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 512, 1088);

  // Dynamic Island pill
  ctx.fillStyle = '#02040a';
  ctx.beginPath();
  ctx.roundRect(186, 30, 140, 38, 19);
  ctx.fill();

  // Status bar
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('12:30', 42, 56);

  // Brand headline
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText('BX MOBILE', 40, 152);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 32px system-ui, sans-serif';
  ctx.fillText('ZONE', 228, 152);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText('Global Service Marketplace', 40, 186);

  // Hero card inside phone screen
  ctx.fillStyle = 'rgba(15, 29, 59, 0.88)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 234, 440, 190, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('THREE CORE VERTICALS', 66, 282);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('Trusted Mobile Care', 66, 328);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillText('Repair · Software · Social Growth', 66, 366);

  // 3 service rows inside screen
  const rows = [
    { label: '01  Mobile Repair & Servicing', sub: 'Display, Battery, Diagnostics', accent: '#38bdf8' },
    { label: '02  Mobile Software & Setup', sub: 'OS Updates, Backup, Transfer', accent: '#60a5fa' },
    { label: '03  Social Media Services', sub: 'Content, Strategy, Analytics', accent: '#a78bfa' },
  ];

  rows.forEach((row, i) => {
    const y = 460 + i * 138;
    ctx.fillStyle = 'rgba(15, 25, 48, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(36, y, 440, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = row.accent;
    ctx.beginPath();
    ctx.roundRect(62, y + 28, 10, 58, 5);
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(row.label, 92, y + 50);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 17px system-ui, sans-serif';
    ctx.fillText(row.sub, 92, y + 80);
  });

  // Footer booking bar
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.roundRect(36, 916, 440, 74, 24);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Book Verified Service', 256, 962);

  // Home indicator
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.roundRect(178, 1046, 156, 8, 4);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, 'rgba(3, 8, 22, 0.75)');
  grad.addColorStop(0.55, 'rgba(37, 99, 235, 0.14)');
  grad.addColorStop(1, 'rgba(5, 9, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HeroPhone3D() {
  const { language } = useApp();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [finish, setFinish] = useState<FinishId>('titanium');
  const [view, setView] = useState<ViewId>('hero');
  const [webglFailed, setWebglFailed] = useState(false);

  const finishRef = useRef<FinishId>('titanium');
  const viewRef = useRef<ViewId>('hero');
  const userDraggingRef = useRef(false);
  const dragAngleRef = useRef({ rotY: VIEW_TARGETS.hero.rotY, rotX: VIEW_TARGETS.hero.rotX });

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    viewRef.current = view;
    dragAngleRef.current = {
      rotY: VIEW_TARGETS[view].rotY,
      rotX: VIEW_TARGETS[view].rotX,
    };
  }, [view]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglFailed(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const width = container.clientWidth || 520;
      const height = container.clientHeight || 520;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 0.15, VIEW_TARGETS.hero.camZ);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.cursor = 'grab';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      // Studio lighting rig
      const hemi = new THREE.HemisphereLight(0xcce4ff, 0x0b1530, 0.9);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.2);
      keyLight.position.set(4, 5, 5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(FINISH_PALETTE.titanium.rimColor, 2.1);
      rimLight.position.set(-4.5, 2.2, -3.5);
      scene.add(rimLight);

      const fillViolet = new THREE.DirectionalLight(0x8b5cf6, 0.95);
      fillViolet.position.set(3.8, -2.5, -3.0);
      scene.add(fillViolet);

      // Composite multi-part smartphone group
      const phoneGroup = new THREE.Group();
      scene.add(phoneGroup);

      const frameMat = new THREE.MeshPhysicalMaterial({
        color: FINISH_PALETTE.titanium.frame,
        metalness: 0.92,
        roughness: 0.22,
        clearcoat: 0.3,
        clearcoatRoughness: 0.25,
      });

      const backMat = new THREE.MeshPhysicalMaterial({
        color: FINISH_PALETTE.titanium.back,
        metalness: 0.25,
        roughness: 0.42,
        clearcoat: 0.85,
        clearcoatRoughness: 0.16,
      });

      const ringMat = new THREE.MeshStandardMaterial({
        color: FINISH_PALETTE.titanium.ring,
        metalness: 0.95,
        roughness: 0.18,
      });

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x060b16,
        metalness: 0.1,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      });

      // 1. Primary Titanium Chassis (beveled rounded extrusion)
      const bodyW = 1.62;
      const bodyH = 3.34;
      const bodyDepth = 0.16;
      const bodyShape = createRoundedRectShape(bodyW, bodyH, 0.26);
      const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
        depth: bodyDepth,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 5,
        curveSegments: 16,
      });
      bodyGeo.center();
      const chassisMesh = new THREE.Mesh(bodyGeo, frameMat);
      phoneGroup.add(chassisMesh);

      // 2. Back Matte Glass Panel
      const backShape = createRoundedRectShape(bodyW - 0.04, bodyH - 0.04, 0.24);
      const backGeo = new THREE.ShapeGeometry(backShape, 16);
      const backPlate = new THREE.Mesh(backGeo, backMat);
      backPlate.position.z = -(bodyDepth / 2 + 0.026);
      backPlate.rotation.y = Math.PI;
      phoneGroup.add(backPlate);

      // 3. Front Bezel Plate
      const frontPlate = new THREE.Mesh(backGeo, glassMat);
      frontPlate.position.z = bodyDepth / 2 + 0.026;
      phoneGroup.add(frontPlate);

      // 4. OLED Display with Procedural BX MOBILE ZONE UI Texture
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const screenTex = createScreenTexture(maxAniso);
      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.08,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const screenGeo = new THREE.PlaneGeometry(bodyW - 0.16, bodyH - 0.18);
      const screenMesh = new THREE.Mesh(screenGeo, screenMat);
      screenMesh.position.z = bodyDepth / 2 + 0.028;
      phoneGroup.add(screenMesh);

      // 5. Rear Camera Plateau Island
      const islandShape = createRoundedRectShape(0.76, 0.80, 0.16);
      const islandGeo = new THREE.ExtrudeGeometry(islandShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 3,
      });
      islandGeo.center();
      const islandMesh = new THREE.Mesh(islandGeo, backMat);
      islandMesh.position.set(0.32, 1.12, -(bodyDepth / 2 + 0.05));
      phoneGroup.add(islandMesh);

      // 6. Triple Sapphire Optical Lenses
      const lensOffsets: Array<[number, number]> = [
        [0.49, 1.28],
        [0.49, 0.96],
        [0.18, 1.12],
      ];
      const bezelGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.07, 28);
      const opticGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.076, 24);
      const irisGeo = new THREE.RingGeometry(0.032, 0.068, 24);
      const irisMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      });
      const lensGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x091326,
        metalness: 0.2,
        roughness: 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
      });

      lensOffsets.forEach(([lx, ly]) => {
        const bezel = new THREE.Mesh(bezelGeo, ringMat);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(lx, ly, -(bodyDepth / 2 + 0.088));
        phoneGroup.add(bezel);

        const optic = new THREE.Mesh(opticGeo, lensGlassMat);
        optic.rotation.x = Math.PI / 2;
        optic.position.set(lx, ly, -(bodyDepth / 2 + 0.09));
        phoneGroup.add(optic);

        const iris = new THREE.Mesh(irisGeo, irisMat);
        iris.position.set(lx, ly, -(bodyDepth / 2 + 0.13));
        iris.rotation.y = Math.PI;
        phoneGroup.add(iris);
      });

      // Flash LED & sensor dot
      const flashGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.02, 20);
      const flashMat = new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: 0xffe9b0,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      });
      const flash = new THREE.Mesh(flashGeo, flashMat);
      flash.rotation.x = Math.PI / 2;
      flash.position.set(0.18, 1.36, -(bodyDepth / 2 + 0.082));
      phoneGroup.add(flash);

      // 7. Side Tactile Buttons
      const sideBtnGeo = new THREE.BoxGeometry(0.032, 0.42, 0.055);
      const powerBtn = new THREE.Mesh(sideBtnGeo, ringMat);
      powerBtn.position.set(bodyW / 2 + 0.03, 0.48, 0);
      phoneGroup.add(powerBtn);

      const volGeo = new THREE.BoxGeometry(0.032, 0.28, 0.055);
      const volUp = new THREE.Mesh(volGeo, ringMat);
      volUp.position.set(-(bodyW / 2 + 0.03), 0.72, 0);
      phoneGroup.add(volUp);

      const volDown = new THREE.Mesh(volGeo, ringMat);
      volDown.position.set(-(bodyW / 2 + 0.03), 0.34, 0);
      phoneGroup.add(volDown);

      // 8. Bottom USB-C Port Accent
      const portGeo = new THREE.BoxGeometry(0.26, 0.025, 0.07);
      const portMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.6, metalness: 0.8 });
      const portMesh = new THREE.Mesh(portGeo, portMat);
      portMesh.position.set(0, -(bodyH / 2 + 0.025), 0);
      phoneGroup.add(portMesh);

      // 9. Precision Orbital Halo Rings (subtle accent)
      const haloGeo = new THREE.TorusGeometry(2.38, 0.012, 12, 96);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
      });
      const haloRing = new THREE.Mesh(haloGeo, haloMat);
      haloRing.rotation.x = Math.PI * 0.44;
      haloRing.rotation.y = Math.PI * 0.14;
      scene.add(haloRing);

      // 10. Ground Contact Shadow Plane
      const shadowTex = createContactShadowTexture();
      const shadowGeo = new THREE.PlaneGeometry(3.6, 2.2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.set(0, -2.18, 0);
      scene.add(shadowPlane);

      // Pointer drag interaction
      let lastX = 0;
      let lastY = 0;
      const dom = renderer.domElement;

      const onPointerDown = (e: PointerEvent) => {
        userDraggingRef.current = true;
        lastX = e.clientX;
        lastY = e.clientY;
        dom.style.cursor = 'grabbing';
        dom.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!userDraggingRef.current) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        dragAngleRef.current.rotY += dx * 0.0085;
        dragAngleRef.current.rotX = THREE.MathUtils.clamp(
          dragAngleRef.current.rotX + dy * 0.006,
          -0.65,
          0.65,
        );
      };

      const onPointerUp = (e: PointerEvent) => {
        userDraggingRef.current = false;
        dom.style.cursor = 'grab';
        try {
          dom.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      };

      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('pointercancel', onPointerUp);

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 520;
        const h = container.clientHeight || 520;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      // Pre-allocated helpers
      const targetFrameColor = new THREE.Color();
      const targetBackColor = new THREE.Color();
      const targetRingColor = new THREE.Color();
      const targetRimColor = new THREE.Color();
      const clock = new THREE.Clock();

      let frameId = 0;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const glCtx = renderer.getContext() as WebGL2RenderingContext;
        if (typeof glCtx.fenceSync === 'function') {
          const sync = glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
          glCtx.flush();
          const poll = () => {
            if (disposed) return;
            const status = sync && glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS);
            if (status === glCtx.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) glCtx.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      phoneGroup.rotation.set(VIEW_TARGETS.hero.rotX, VIEW_TARGETS.hero.rotY, 0);

      const tick = () => {
        if (disposed || !renderer) return;
        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();

        const palette = FINISH_PALETTE[finishRef.current];
        targetFrameColor.setHex(palette.frame);
        targetBackColor.setHex(palette.back);
        targetRingColor.setHex(palette.ring);
        targetRimColor.setHex(palette.rimColor);

        frameMat.color.lerp(targetFrameColor, 1 - Math.exp(-6 * delta));
        backMat.color.lerp(targetBackColor, 1 - Math.exp(-6 * delta));
        ringMat.color.lerp(targetRingColor, 1 - Math.exp(-6 * delta));
        rimLight.color.lerp(targetRimColor, 1 - Math.exp(-6 * delta));

        const targetCamZ = VIEW_TARGETS[viewRef.current].camZ;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, delta);

        const idleSway = !reducedMotion && !userDraggingRef.current && viewRef.current === 'hero'
          ? Math.sin(elapsed * 0.55) * 0.22
          : 0;
        const targetRotY = dragAngleRef.current.rotY + idleSway;
        const targetRotX = dragAngleRef.current.rotX;

        phoneGroup.rotation.y = THREE.MathUtils.damp(phoneGroup.rotation.y, targetRotY, 7, delta);
        phoneGroup.rotation.x = THREE.MathUtils.damp(phoneGroup.rotation.x, targetRotX, 7, delta);
        phoneGroup.position.y = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.09;

        if (!reducedMotion) {
          haloRing.rotation.z = elapsed * 0.12;
        }

        renderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
        bodyGeo.dispose();
        backGeo.dispose();
        screenGeo.dispose();
        islandGeo.dispose();
        bezelGeo.dispose();
        opticGeo.dispose();
        irisGeo.dispose();
        flashGeo.dispose();
        sideBtnGeo.dispose();
        volGeo.dispose();
        portGeo.dispose();
        haloGeo.dispose();
        shadowGeo.dispose();
        screenTex.dispose();
        shadowTex.dispose();
        envTex.dispose();
        frameMat.dispose();
        backMat.dispose();
        ringMat.dispose();
        glassMat.dispose();
        screenMat.dispose();
        lensGlassMat.dispose();
        irisMat.dispose();
        flashMat.dispose();
        portMat.dispose();
        haloMat.dispose();
        shadowMat.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglFailed(true);
      renderer?.dispose();
    }
  }, []);

  return (
    <div className="relative flex flex-col items-center w-full">
      {webglFailed ? (
        <div className="w-full h-[380px] sm:h-[460px] rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0b1530] via-[#091224] to-[#111c3d] flex flex-col items-center justify-center p-6 text-center">
          <img
            src="/src/assets/images/cat_mobile_software_1798402874478.jpg"
            alt="Flagship smartphone device showcase"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover rounded-xl opacity-90"
          />
        </div>
      ) : (
        <div
          ref={mountRef}
          className="w-full h-[390px] sm:h-[470px] lg:h-[520px] select-none touch-none"
          aria-label="Interactive 3D smartphone showcase"
        />
      )}

      {/* Compact single-row bottom dock below WebGL canvas (no backdrop-blur over WebGL) */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/50 bg-[#0b142a] px-3 py-2">
        <div className="flex items-center gap-1.5 pr-2 border-r border-slate-700/60">
          {([
            { id: 'titanium', swatch: 'bg-slate-400', label: t(language, 'heroFinishTitanium') },
            { id: 'midnight', swatch: 'bg-indigo-900', label: t(language, 'heroFinishMidnight') },
            { id: 'cobalt', swatch: 'bg-blue-600', label: t(language, 'heroFinishCobalt') },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFinish(opt.id)}
              title={opt.label}
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                finish === opt.id ? 'ring-2 ring-cyan-400 scale-110' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span className={`w-4 h-4 rounded-full ${opt.swatch}`} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {([
            { id: 'front', label: t(language, 'heroViewFront') },
            { id: 'camera', label: t(language, 'heroViewCamera') },
            { id: 'hero', label: t(language, 'heroViewReset') },
          ] as const).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setView(btn.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === btn.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2.5 text-xs text-slate-400 text-center">{t(language, 'heroDragHint')}</p>
    </div>
  );
}
