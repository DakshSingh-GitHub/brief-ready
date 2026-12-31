"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RotateCcw } from "lucide-react";
import { useSettings } from "@/lib/settings";

export interface StageCameraTarget {
  id: string;
  objectName: string | null;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

// Zoomed stage targets calibrated for the LEFT 62% viewport column
export const STAGE_TARGETS: StageCameraTarget[] = [
  {
    id: "overview",
    objectName: null,
    camPos: [0.0, 9.2, 42.0], // dynamically adjusted by aspect ratio so all 7 stations fit cleanly
    lookAt: [0.0, 1.0, 0.0],
  },
  {
    id: "intake",
    objectName: "Stage_01_Intake",
    camPos: [-12.4, 3.0, 7.6],
    lookAt: [-10.8, 1.25, 0.0],
  },
  {
    id: "guardrails",
    objectName: "Stage_02_Guardrails",
    camPos: [-8.5, 3.0, 7.4],
    lookAt: [-7.2, 1.3, 0.0],
  },
  {
    id: "rubrics",
    objectName: "Stage_03_Rubrics",
    camPos: [-4.9, 3.2, 7.6],
    lookAt: [-3.6, 1.25, 0.0],
  },
  {
    id: "extractor",
    objectName: "Stage_04_Extractor",
    camPos: [0.8, 3.3, 8.0],
    lookAt: [0.0, 1.75, 0.0],
  },
  {
    id: "verifier",
    objectName: "Stage_05_Verifier",
    camPos: [4.9, 3.1, 7.8],
    lookAt: [3.6, 1.15, 0.35],
  },
  {
    id: "assembler",
    objectName: "Stage_06_Assembler",
    camPos: [8.5, 3.1, 7.7],
    lookAt: [7.2, 1.2, 0.0],
  },
  {
    id: "output",
    objectName: "Stage_07_Output",
    camPos: [12.3, 3.2, 7.8],
    lookAt: [10.8, 1.25, 0.0],
  },
];

function computeOverviewDistance(aspect: number, fovDeg: number): number {
  const vFov = THREE.MathUtils.degToRad(fovDeg);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.5, aspect));
  // Full sculpture width is ~26.4 units; pad to halfW = 14.8 for generous margin on both ends
  const halfW = 14.8;
  return Math.min(72, Math.max(26, halfW / Math.tan(hFov / 2)));
}

interface PipelineVisualSceneProps {
  stageProgress: number;
  activeIndex: number;
  resetSignal?: number;
}

export function PipelineVisualScene({
  stageProgress,
  activeIndex,
  resetSignal = 0,
}: PipelineVisualSceneProps) {
  const { resolvedTheme } = useSettings();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(stageProgress);
  const activeIdxRef = useRef(activeIndex);
  const themeRef = useRef(resolvedTheme);
  const userOrbitingRef = useRef(false);

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [userOrbiting, setUserOrbiting] = useState(false);

  useEffect(() => {
    progressRef.current = stageProgress;
  }, [stageProgress]);

  // Immediately exit free-orbit mode whenever the user scrolls the right content column
  useEffect(() => {
    const handlePageScroll = () => {
      if (userOrbitingRef.current) {
        userOrbitingRef.current = false;
        setUserOrbiting(false);
      }
    };
    window.addEventListener("scroll", handlePageScroll, { passive: true });
    return () => window.removeEventListener("scroll", handlePageScroll);
  }, []);

  useEffect(() => {
    activeIdxRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    themeRef.current = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    if (resetSignal > 0) {
      userOrbitingRef.current = false;
      queueMicrotask(() => setUserOrbiting(false));
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const isDark = themeRef.current === "dark";
    const bgColor = new THREE.Color(isDark ? "#191613" : "#f6f2ea");
    scene.background = bgColor;
    scene.fog = new THREE.Fog(bgColor, 55, 115);

    const initAspect = container.clientWidth / Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(34, initAspect, 0.1, 180);
    const initDist = computeOverviewDistance(initAspect, 34);
    camera.position.set(0.0, initDist * 0.22, initDist);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Interactive OrbitControls — users can rotate & zoom freely while idling
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = true; // pinch / mouse wheel inside canvas
    controls.minDistance = 4.2;
    controls.maxDistance = 80;
    controls.minPolarAngle = Math.PI * 0.10;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...STAGE_TARGETS[0].lookAt);
    controls.update();

    const onControlStart = () => {
      if (!userOrbitingRef.current) {
        userOrbitingRef.current = true;
        setUserOrbiting(true);
      }
    };
    controls.addEventListener("start", onControlStart);

    // Studio environment reflections for brushed brass & glass
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = isDark ? 0.58 : 0.75;

    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0xfff0d9 : 0xfffaf2,
      isDark ? 0x261f19 : 0xd8cec0,
      isDark ? 0.95 : 1.28
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, isDark ? 2.25 : 1.95);
    keyLight.position.set(10, 18, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe08a5e, isDark ? 1.4 : 0.75);
    rimLight.position.set(-14, 9, -12);
    scene.add(rimLight);

    const activeSpot = new THREE.PointLight(0xffd2a0, isDark ? 14 : 7, 14, 1.4);
    activeSpot.position.set(0, 5.2, 4.0);
    scene.add(activeSpot);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 70),
      new THREE.ShadowMaterial({ opacity: isDark ? 0.45 : 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.42;
    floor.receiveShadow = true;
    scene.add(floor);

    const stageObjects = new Map<string, { obj: THREE.Object3D; baseY: number }>();
    const dataPulses: Array<{ obj: THREE.Object3D; baseX: number; index: number }> = [];
    const dataCaps: Array<{ obj: THREE.Object3D; baseX: number; index: number }> = [];
    let outerRing: THREE.Object3D | null = null;
    let innerRing: THREE.Object3D | null = null;
    let microRing: THREE.Object3D | null = null;
    let coreMesh: THREE.Object3D | null = null;

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      "/models/briefready-pipeline.glb",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
          if (/^Stage_0\d_[A-Za-z]+$/.test(node.name)) {
            stageObjects.set(node.name, { obj: node, baseY: node.position.y });
          }
          if (/^Data_Pulse_\d+$/.test(node.name)) {
            const idx = Number(node.name.replace("Data_Pulse_", "")) || 1;
            dataPulses.push({ obj: node, baseX: node.position.x, index: idx });
          }
          if (/^Data_Pulse_Cap_\d+$/.test(node.name)) {
            const idx = Number(node.name.replace("Data_Pulse_Cap_", "")) || 1;
            dataCaps.push({ obj: node, baseX: node.position.x, index: idx });
          }
          if (node.name === "S4_Ring_Outer" || node.name === "Torus_001" || node.name === "Torus.001") {
            outerRing = node;
          } else if (node.name === "S4_Ring_Inner" || node.name === "Torus_002" || node.name === "Torus.002") {
            innerRing = node;
          } else if (node.name === "S4_Ring_Micro" || node.name === "Torus_003" || node.name === "Torus.003") {
            microRing = node;
          } else if (node.name === "S4_GeminiCore" || node.name === "Icosphere") {
            coreMesh = node;
          }
        });
        scene.add(root);
        setLoadState("ready");
      },
      undefined,
      () => {
        if (!disposed) setLoadState("error");
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
    const targetBgColor = new THREE.Color();
    const clock = new THREE.Clock();

    let rafId = 0;
    function animate() {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const darkNow = themeRef.current === "dark";
      targetBgColor.set(darkNow ? "#191613" : "#f6f2ea");
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBgColor, 0.08);
      }
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.lerp(targetBgColor, 0.08);
      }
      scene.environmentIntensity = THREE.MathUtils.lerp(
        scene.environmentIntensity,
        darkNow ? 0.58 : 0.75,
        0.08
      );
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, darkNow ? 0.95 : 1.28, 0.08);
      activeSpot.intensity = THREE.MathUtils.lerp(activeSpot.intensity, darkNow ? 14 : 7, 0.08);

      // Compute aspect-aware overview framing + guided scroll camera
      if (!userOrbitingRef.current) {
        const overviewDist = computeOverviewDistance(camera.aspect, camera.fov);
        const maxIdx = STAGE_TARGETS.length - 1;
        const clamped = Math.max(0, Math.min(maxIdx, progressRef.current));
        const i0 = Math.floor(clamped);
        const i1 = Math.min(maxIdx, i0 + 1);
        const frac = clamped - i0;
        const smoothFrac = frac * frac * (3 - 2 * frac);

        const t0 = STAGE_TARGETS[i0];
        const t1 = STAGE_TARGETS[i1];

        const p0x = t0.camPos[0];
        const p0y = i0 === 0 ? overviewDist * 0.22 : t0.camPos[1];
        const p0z = i0 === 0 ? overviewDist : t0.camPos[2];

        const p1x = t1.camPos[0];
        const p1y = i1 === 0 ? overviewDist * 0.22 : t1.camPos[1];
        const p1z = i1 === 0 ? overviewDist : t1.camPos[2];

        targetCamPos.set(
          THREE.MathUtils.lerp(p0x, p1x, smoothFrac),
          THREE.MathUtils.lerp(p0y, p1y, smoothFrac),
          THREE.MathUtils.lerp(p0z, p1z, smoothFrac)
        );
        targetLookAt.set(
          THREE.MathUtils.lerp(t0.lookAt[0], t1.lookAt[0], smoothFrac),
          THREE.MathUtils.lerp(t0.lookAt[1], t1.lookAt[1], smoothFrac),
          THREE.MathUtils.lerp(t0.lookAt[2], t1.lookAt[2], smoothFrac)
        );

        camera.position.lerp(targetCamPos, 0.14);
        controls.target.lerp(targetLookAt, 0.14);
      }

      controls.update();

      const activeTarget = STAGE_TARGETS[activeIdxRef.current] ?? STAGE_TARGETS[0];
      activeSpot.position.x = THREE.MathUtils.lerp(activeSpot.position.x, activeTarget.lookAt[0], 0.08);

      stageObjects.forEach((entry, name) => {
        const isCurrent = activeTarget.objectName === name;
        const desiredY = entry.baseY + (isCurrent ? 0.18 : 0.0);
        entry.obj.position.y = THREE.MathUtils.lerp(entry.obj.position.y, desiredY, 0.08);
      });

      if (outerRing) outerRing.rotation.y = elapsed * 0.20;
      if (innerRing) innerRing.rotation.x = -elapsed * 0.30;
      if (microRing) microRing.rotation.z = elapsed * 0.42;
      if (coreMesh) {
        coreMesh.scale.setScalar(1 + Math.sin(elapsed * 2.1) * 0.045);
      }

      for (const dp of dataPulses) {
        const cycle = (elapsed * 0.52 + dp.index * 0.17) % 1;
        dp.obj.position.x = dp.baseX - 0.56 + cycle * 1.12;
        dp.obj.position.y = 0.56 + Math.sin(cycle * Math.PI) * 0.14;
      }
      for (const dc of dataCaps) {
        const cycle = (elapsed * 0.52 + dc.index * 0.17) % 1;
        dc.obj.position.x = dc.baseX - 0.56 + cycle * 1.12;
        dc.obj.position.y = 0.56 + Math.sin(cycle * Math.PI) * 0.14;
      }

      renderer.render(scene, camera);
    }
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      resizeObserver.disconnect();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  function handleResetView() {
    userOrbitingRef.current = false;
    setUserOrbiting(false);
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab overscroll-contain active:cursor-grabbing"
        aria-label="Interactive 3D BriefReady architecture model — drag to rotate and zoom"
      />

      {/* Subtle interaction hint & Reset View button */}
      {loadState === "ready" && (
        <div className="no-print absolute top-3 left-3 flex items-center gap-2">
          <span
            className="pointer-events-none rounded-[8px] border px-2.5 py-1 font-mono text-[11px]"
            style={{
              backgroundColor: "color-mix(in srgb, var(--bg-card) 86%, transparent)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-muted)",
              backdropFilter: "blur(6px)",
            }}
          >
            {userOrbiting ? "Free orbit active" : "Drag to rotate · Scroll to zoom"}
          </span>

          {userOrbiting && (
            <button
              type="button"
              onClick={handleResetView}
              className="btn-secondary inline-flex h-7 items-center gap-1.5 px-2.5 text-[11px] font-medium"
            >
              <RotateCcw size={12} strokeWidth={1.5} />
              <span>Reset view</span>
            </button>
          )}
        </div>
      )}

      {loadState === "loading" && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px]"
          style={{ color: "var(--text-muted)" }}
        >
          Loading detailed 3D Blender model...
        </div>
      )}
      {loadState === "error" && (
        <div
          className="absolute inset-0 flex items-center justify-center p-6 text-center text-[14px]"
          style={{ color: "var(--contradiction-fg)" }}
        >
          Could not load /models/briefready-pipeline.glb. Refresh or rebuild the static export.
        </div>
      )}
    </div>
  );
}
