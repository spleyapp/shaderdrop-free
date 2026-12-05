// ShaderDrop — Liquid Iridescent Silk Hero (React Three Fiber / Three.js Component)
// Baked live parameters from ShaderDrop Studio. Zero external textures required.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const VERTEX_SHADER = `uniform float uTime;
uniform float uSpeed;
uniform float uWaveScale;
uniform float uAmplitude;
uniform vec2 uMouse;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vElevation;


vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm3(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return value;
}


float sampleHeight(vec2 p, float t) {
  float n1 = snoise(vec3(p * uWaveScale * 0.45, t * 0.35));
  float n2 = snoise(vec3(p * uWaveScale * 1.15 + vec2(3.1, -1.7), t * 0.6)) * 0.45;
  float dMouse = length(p - uMouse * 2.2);
  float ripple = sin(dMouse * 8.0 - t * 4.0) * exp(-dMouse * 1.4) * 0.22;
  return (n1 + n2 + ripple) * uAmplitude;
}

void main() {
  vUv = uv;
  float t = uTime * uSpeed;
  vec3 pos = position;
  float h = sampleHeight(pos.xy, t);
  pos.z += h;
  vElevation = h;

  float eps = 0.03;
  float hx = sampleHeight(pos.xy + vec2(eps, 0.0), t);
  float hy = sampleHeight(pos.xy + vec2(0.0, eps), t);
  vec3 calcNormal = normalize(vec3(h - hx, h - hy, eps));

  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldPos = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * calcNormal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAGMENT_SHADER = `uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uIridescence;
uniform float uTime;
uniform float uSpeed;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vElevation;

vec3 spectral(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L1 = normalize(vec3(2.2, 2.5, 3.0));
  vec3 L2 = normalize(vec3(-2.5, -1.2, 1.8));

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0), 3.0);

  float crest = clamp(vElevation * 1.6 + 0.52, 0.0, 1.0);
  vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.85, crest));
  col = mix(col, uColorC, smoothstep(0.55, 1.0, crest) * 0.78);

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  vec3 H = normalize(L1 + V);
  float spec = pow(max(dot(N, H), 0.0), 42.0);

  vec3 pearl = spectral(ndv * 1.35 + vElevation * 0.9 + uTime * uSpeed * 0.06);
  col += pearl * fresnel * uIridescence * 0.72;
  col *= (0.42 + diff1 * 0.75 + diff2 * 0.32);
  col += (uColorC * 0.55 + vec3(0.45)) * spec * 0.85;

  // Soft studio edge vignette on ribbon borders
  vec2 edge = abs(vUv - 0.5) * 2.0;
  float alpha = 1.0 - smoothstep(0.92, 1.0, max(edge.x, edge.y));
  gl_FragColor = vec4(col, alpha);
}`;

export function LiquidSilkHeroMesh(props: JSX.IntrinsicElements['mesh']) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
  uTime: { value: 0 },
  uMouse: { value: new THREE.Vector2(0, 0) },
  uColorA: { value: new THREE.Color('#0b1026') },
  uColorB: { value: new THREE.Color('#6366f1') },
  uColorC: { value: new THREE.Color('#22d3ee') },
  uSpeed: { value: 0.75 },
  uWaveScale: { value: 1.65 },
  uAmplitude: { value: 0.42 },
  uIridescence: { value: 0.85 },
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
      <planeGeometry args={[4.8, 3.2, 128, 96]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        transparent={true}
      />
    </mesh>
  );
}
