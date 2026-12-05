// ShaderDrop — Volumetric Aurora & Cosmic Nebula Skybox (React Three Fiber / Three.js Component)
// Baked live parameters from ShaderDrop Studio. Zero external textures required.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const VERTEX_SHADER = `varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT_SHADER = `uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uStarDensity;
uniform vec3 uAuroraA;
uniform vec3 uAuroraB;
uniform vec3 uSpaceColor;

varying vec3 vDir;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float t = uTime * uSpeed;

  // Deep zenith-to-horizon space gradient
  float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uSpaceColor * 1.8 + vec3(0.02, 0.04, 0.09), uSpaceColor, smoothstep(0.35, 0.9, elev));

  // Volumetric nebula backdrop
  vec2 nebUv = d.xz / (abs(d.y) + 0.65);
  float neb = fbm2(nebUv * 1.4 + vec2(t * 0.03, -t * 0.02));
  col += mix(uAuroraB, uAuroraA, neb) * pow(max(neb, 0.0), 2.5) * 0.28;

  // Ray-layered polar aurora curtains above horizon
  if (d.y > -0.15) {
    vec3 auroraAccum = vec3(0.0);
    for (int i = 0; i < 10; i++) {
      float fi = float(i);
      float h = 0.45 + fi * 0.14;
      vec2 p = d.xz / max(d.y + 0.28, 0.14) * h;
      float wave = sin(p.x * 1.35 + t * 0.8 + fbm2(p * 0.6 + t * 0.15) * 3.6);
      float curtain = exp(-abs(p.y + wave * 0.95) * 2.2);
      float streaks = 0.55 + 0.45 * sin(p.x * 14.0 + fi * 1.7 + t * 2.1);
      vec3 bandCol = mix(uAuroraA, uAuroraB, fi / 9.0);
      auroraAccum += bandCol * curtain * streaks * (1.0 - fi / 11.0);
    }
    float horizonMask = smoothstep(-0.1, 0.25, d.y);
    col += auroraAccum * 0.24 * uIntensity * horizonMask;
  }

  // Crisp multi-scale procedural starfield
  vec2 starUv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * 95.0;
  vec2 sId = floor(starUv);
  vec2 sF = fract(starUv) - 0.5;
  float rnd = hash21(sId);
  float starThresh = clamp(1.0 - 0.035 * uStarDensity, 0.88, 0.999);
  if (rnd > starThresh) {
    float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + rnd * 120.0);
    float bright = smoothstep(0.24, 0.02, length(sF)) * twinkle;
    col += vec3(0.85, 0.93, 1.0) * bright * 1.25;
  }

  gl_FragColor = vec4(col, 1.0);
}`;

export function AuroraNebulaSkyboxMesh(props: JSX.IntrinsicElements['mesh']) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
  uTime: { value: 0 },
  uAuroraA: { value: new THREE.Color('#10ffb8') },
  uAuroraB: { value: new THREE.Color('#8b5cf6') },
  uSpaceColor: { value: new THREE.Color('#040714') },
  uSpeed: { value: 0.55 },
  uIntensity: { value: 1.25 },
  uStarDensity: { value: 1 },
    }),
    []
  );

  useFrame(({ clock, pointer, size }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    if (matRef.current.uniforms.uMouse) {
      matRef.current.uniforms.uMouse.value.set(pointer.x, pointer.y);
    }
    if (matRef.current.uniforms.uResolution) {
      matRef.current.uniforms.uResolution.value.set(size.width, size.height);
    }
  });

  return (
    <mesh {...props}>
      <sphereGeometry args={[28, 64, 48]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        transparent={false}
      />
    </mesh>
  );
}
