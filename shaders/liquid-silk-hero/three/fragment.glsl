uniform vec3 uColorA;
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
}
