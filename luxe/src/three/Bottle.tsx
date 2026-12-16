"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { MeshTransmissionMaterial, RoundedBox } from "@react-three/drei";
import type { BottleStyle } from "@/lib/types";

export const DEFAULT_BOTTLE: BottleStyle = { shape: "tall", glass: "#f1e2c4", liquid: "#c9913f", cap: "facet", capColor: "#c8a86b", capMetal: true };

/** Canvas texture for the front plaque — an abstract maison mark, never a brand logo. */
function useLabelTexture(text: string, sub: string, dark: boolean) {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 512, 320);
    if (dark) {
      grad.addColorStop(0, "#15120f");
      grad.addColorStop(1, "#0b0a08");
    } else {
      grad.addColorStop(0, "#f7f1e5");
      grad.addColorStop(1, "#e9dfcb");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "#c8a86b";
    g.lineWidth = 3;
    g.strokeRect(14, 14, 484, 292);
    g.lineWidth = 1;
    g.strokeRect(24, 24, 464, 272);
    g.fillStyle = dark ? "#e3cd98" : "#2a2118";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "300 96px Georgia, 'Times New Roman', serif";
    g.fillText(text, 256, 140);
    g.font = "400 24px Georgia, serif";
    g.fillStyle = "#b8955a";
    const spaced = sub.split("").join(String.fromCharCode(8202));
    g.fillText(spaced, 256, 225);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [text, sub, dark]);
}

function latheProfile(shape: BottleStyle["shape"]) {
  const pts: THREE.Vector2[] = [];
  if (shape === "flask") {
    // Amphora / teardrop silhouette
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const t = i / n; // 0 bottom → 1 top
      const y = -0.85 + t * 1.75;
      const r = 0.08 + 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.9) * (1 - 0.55 * t) + (t > 0.92 ? -0.02 : 0);
      pts.push(new THREE.Vector2(Math.max(0.16, r), y));
    }
    pts.unshift(new THREE.Vector2(0, -0.85));
    pts.push(new THREE.Vector2(0, 0.9));
    return pts;
  }
  // Rounded cylinder
  const R = 0.62, H = 0.78, rr = 0.1;
  pts.push(new THREE.Vector2(0, -H));
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(R - rr + Math.cos(a) * rr, -H + rr + Math.sin(a) * rr));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new THREE.Vector2(R - rr + Math.cos(a) * rr, H - rr + Math.sin(a) * rr));
  }
  pts.push(new THREE.Vector2(0, H));
  return pts;
}

interface BodyDims { w: number; h: number; d: number; top: number }
function dims(shape: BottleStyle["shape"]): BodyDims {
  switch (shape) {
    case "tall": return { w: 1.0, h: 1.7, d: 0.58, top: 0.85 };
    case "square": return { w: 1.3, h: 1.3, d: 0.62, top: 0.65 };
    case "pillar": return { w: 0.78, h: 1.8, d: 0.78, top: 0.9 };
    case "octagon": return { w: 1.36, h: 1.42, d: 1.36, top: 0.71 };
    case "round": return { w: 1.24, h: 1.56, d: 1.24, top: 0.78 };
    case "flask": return { w: 1.3, h: 1.75, d: 1.3, top: 0.9 };
  }
}

function BodyGeometry({ shape, scale = 1 }: { shape: BottleStyle["shape"]; scale?: number }) {
  const d = dims(shape);
  const lathe = useMemo(() => (shape === "round" || shape === "flask" ? new THREE.LatheGeometry(latheProfile(shape), 64) : null), [shape]);
  if (lathe) return <primitive object={lathe} attach="geometry" />;
  if (shape === "octagon") return <cylinderGeometry attach="geometry" args={[0.68 * scale, 0.68 * scale, d.h * scale, 8, 1]} />;
  return null;
}

/** Refractive crystal glass with its own backdrop buffer (renders behind-glass as a dark studio). */
function Crystal({ tint, dark }: { tint: string; dark: boolean }) {
  const bg = useMemo(() => new THREE.Color("#1d1813"), []);
  const color = useMemo(() => new THREE.Color(tint).lerp(new THREE.Color("#ffffff"), dark ? 0.4 : 0.5), [tint, dark]);
  return (
    <MeshTransmissionMaterial
      background={bg}
      color={color}
      samples={6}
      resolution={512}
      transmission={1}
      thickness={0.18}
      roughness={0.02}
      ior={1.35}
      chromaticAberration={0.04}
      anisotropicBlur={0.05}
      distortion={0}
      clearcoat={1}
      clearcoatRoughness={0.04}
      attenuationColor={tint}
      attenuationDistance={dark ? 2.2 : 4}
      envMapIntensity={1.2}
    />
  );
}

export function Bottle({ style = DEFAULT_BOTTLE, quality = "high", label = "LUXÉ", sub = "PARIS · TASHKENT" }: { style?: BottleStyle; quality?: "high" | "low"; label?: string; sub?: string }) {
  const d = dims(style.shape);
  const boxy = style.shape === "tall" || style.shape === "square" || style.shape === "pillar";
  const darkGlass = new THREE.Color(style.glass).getHSL({ h: 0, s: 0, l: 0 }).l < 0.25;
  const labelTex = useLabelTexture(label, sub, !darkGlass);

  const glassMat = useMemo(() => {
    const tint = new THREE.Color(style.glass);
    if (quality === "high") {
      return new THREE.MeshPhysicalMaterial({
        color: tint.clone().lerp(new THREE.Color("#ffffff"), darkGlass ? 0.35 : 0.3),
        transmission: darkGlass ? 0.85 : 1,
        thickness: 0.35,
        roughness: darkGlass ? 0.08 : 0.025,
        ior: 1.52,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        attenuationColor: tint,
        attenuationDistance: darkGlass ? 1.1 : 3,
        specularIntensity: 1,
        envMapIntensity: 1.1,
        metalness: 0,
        side: THREE.FrontSide,
      });
    }
    return new THREE.MeshPhysicalMaterial({
      color: tint.clone().lerp(new THREE.Color("#ffffff"), 0.2),
      transparent: true,
      opacity: darkGlass ? 0.55 : 0.2,
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      specularIntensity: 1,
      envMapIntensity: 2.2,
      depthWrite: false,
    });
  }, [style.glass, quality, darkGlass]);

  const liquidMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(style.liquid),
        roughness: 0.18,
        metalness: 0,
        clearcoat: 0.6,
        sheen: 0.4,
        sheenColor: new THREE.Color(style.liquid).lerp(new THREE.Color("#ffffff"), 0.4),
        emissive: new THREE.Color(style.liquid),
        emissiveIntensity: 0.26,
        envMapIntensity: 0.8,
      }),
    [style.liquid],
  );

  const capMat = useMemo(
    () =>
      style.capMetal
        ? new THREE.MeshPhysicalMaterial({ color: style.capColor, metalness: 1, roughness: 0.22, clearcoat: 0.4, envMapIntensity: 1.6 })
        : new THREE.MeshPhysicalMaterial({ color: style.capColor, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 }),
    [style.capColor, style.capMetal],
  );
  const goldMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#c8a86b", metalness: 1, roughness: 0.18, envMapIntensity: 1.8 }), []);

  const fill = 0.9;
  const liquidH = (d.h - 0.22) * fill;
  const liquidY = -d.h / 2 + 0.14 + liquidH / 2;
  const neckY = d.top;

  return (
    <group>
      {/* Glass body */}
      {boxy ? (
        <RoundedBox args={[d.w, d.h, d.d]} radius={0.07} smoothness={5} castShadow {...(quality === "low" ? { material: glassMat } : {})}>
          {quality === "high" && <Crystal tint={style.glass} dark={darkGlass} />}
        </RoundedBox>
      ) : (
        <mesh castShadow {...(quality === "low" ? { material: glassMat } : {})}>
          <BodyGeometry shape={style.shape} />
          {quality === "high" && <Crystal tint={style.glass} dark={darkGlass} />}
        </mesh>
      )}

      {/* Juice */}
      {boxy ? (
        <RoundedBox args={[d.w - 0.16, liquidH, d.d - 0.16]} radius={0.04} smoothness={3} position={[0, liquidY, 0]} material={liquidMat} />
      ) : style.shape === "octagon" ? (
        <mesh position={[0, liquidY, 0]} material={liquidMat}>
          <cylinderGeometry args={[0.58, 0.58, liquidH, 8]} />
        </mesh>
      ) : (
        style.shape === "flask" ? (
          <mesh position={[0, -0.2, 0]} scale={[1, 1.12, 1]} material={liquidMat}>
            <sphereGeometry args={[0.5, 48, 32]} />
          </mesh>
        ) : (
          <mesh position={[0, liquidY, 0]} material={liquidMat}>
            <cylinderGeometry args={[0.52, 0.52, liquidH, 48]} />
          </mesh>
        )
      )}

      {/* Front plaque */}
      {labelTex && (
        <mesh position={[0, -0.05 * d.h, (style.shape === "octagon" ? 0.59 : boxy ? d.d / 2 : style.shape === "flask" ? 0.55 : 0.62) + 0.004]}>
          <planeGeometry args={[Math.min(0.62, d.w * 0.6), Math.min(0.62, d.w * 0.6) * 0.625]} />
          <meshPhysicalMaterial map={labelTex} roughness={0.35} metalness={0.1} clearcoat={0.5} />
        </mesh>
      )}

      {/* Neck + gold collar */}
      <mesh position={[0, neckY + 0.06, 0]} material={goldMat}>
        <cylinderGeometry args={[0.16, 0.18, 0.14, 32]} />
      </mesh>
      <mesh position={[0, neckY + 0.17, 0]} material={goldMat}>
        <cylinderGeometry args={[0.2, 0.2, 0.1, 48]} />
      </mesh>

      {/* Cap */}
      <group position={[0, neckY + 0.22, 0]}>
        {style.cap === "cube" && <RoundedBox args={[0.52, 0.52, 0.52]} radius={0.04} position={[0, 0.26, 0]} material={capMat} castShadow />}
        {style.cap === "cylinder" && (
          <mesh position={[0, 0.28, 0]} material={capMat} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.56, 64]} />
          </mesh>
        )}
        {style.cap === "tall" && (
          <mesh position={[0, 0.42, 0]} material={capMat} castShadow>
            <cylinderGeometry args={[0.2, 0.24, 0.84, 48]} />
          </mesh>
        )}
        {style.cap === "sphere" && (
          <mesh position={[0, 0.32, 0]} material={capMat} castShadow>
            <sphereGeometry args={[0.34, 64, 48]} />
          </mesh>
        )}
        {style.cap === "facet" && (
          <mesh position={[0, 0.27, 0]} material={capMat} castShadow>
            <cylinderGeometry args={[0.3, 0.36, 0.54, 8, 1]} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/** Total height above the body's origin for framing. */
export function bottleTop(style: BottleStyle) {
  return dims(style.shape).top + 0.22 + (style.cap === "tall" ? 0.84 : 0.6);
}
