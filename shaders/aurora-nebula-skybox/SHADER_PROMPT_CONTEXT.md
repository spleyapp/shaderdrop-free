# SHADER_PROMPT_CONTEXT.md — Volumetric Aurora & Cosmic Nebula Skybox
> Paste this file into Claude Code, Cursor, or Antigravity so your coding agent integrates and modifies this shader WITHOUT breaking uniforms, WebGL precision, or React Three Fiber render loops.

## Verified Architecture Rules
1. **Do NOT use deprecated `three/nodes` imports or mutate uniforms inside React state.** Always update uniforms via `matRef.current.uniforms.<name>.value` inside `useFrame`.
2. **NaN-Safe Math:** All `pow(max(x, 0.0), p)` and `sqrt(max(x, 0.0))` calls are pre-guarded for Apple Metal, ANGLE, and SwiftShader parity.
3. **Dispose Cleanly:** When unmounting in Next.js/React SPAs, dispose `geometry` and `material` to prevent WebGL context loss.

## Uniform Contract (Baked Values)
- `uAuroraA` (color): current baked value = `"#10ffb8"`
- `uAuroraB` (color): current baked value = `"#8b5cf6"`
- `uSpaceColor` (color): current baked value = `"#040714"`
- `uSpeed` (range): current baked value = `0.55`
- `uIntensity` (range): current baked value = `1.25`
- `uStarDensity` (range): current baked value = `1`

## Supported Engine Files in This Export
- `three/vertex.glsl` & `three/fragment.glsl`
- `three/AuroraNebulaSkybox.tsx` (React Three Fiber)
- `vanilla/demo.html` (zero-build standalone preview)

