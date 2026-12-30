# 3D GLB Models Directory — SSS Coir Hero Transformation

Place your approved, commercial-use photogrammetry-scanned `.glb` assets in this folder (`public/models/`). The hero scene (`src/components/three/CoconutJourneyScene.tsx`) automatically detects and loads them via `useGLTF` with Draco support — **zero code changes required** after adding the files!

---

## Required GLB Files

| File Path | Purpose in 6-Stage Scroll Timeline | Required Mesh / Node Naming |
| :--- | :--- | :--- |
| `public/models/coconut-whole.glb` | Optional closed reference (Stage 1) | Root mesh, centered at `(0,0,0)`, Y-up, height ~`1.8–2.2` units |
| `public/models/husk-segments.glb` | **Stage 1–2:** Outer fibrous coconut husk peeling outward into natural wedges | Separate peel child meshes named `husk_0`, `husk_1`, `husk_2`, `husk_3`, `husk_4`, `husk_5` (or 3–6 pieces — all direct mesh children will peel outward radially around the Y axis!) |
| `public/models/coconut-inner.glb` | **Stage 2–3:** Hard brown inner coconut shell with 3 authentic germination eyes at the apex | Root mesh centered at `(0,0,0)`, scaled proportionally inside `husk-segments.glb` |
| `public/models/coco-peat-block.glb` | **Stage 5–6:** Finished compressed rectangular coco peat block (with natural pressed fibres) | Root mesh centered at `(0,0,0)`, width ~`1.8` units, Y-up |

> **Minimum to activate real coconut immediately:**
> Add `coconut-inner.glb` + `husk-segments.glb` (or even just `coconut-whole.glb` for Stage 1!) — the loader probes each file individually and activates each real model the moment it is found.

---

## PBR Material & Export Specifications

- **Format:** Binary glTF 2.0 (`.glb`), Draco-compressed (`gltf-transform` / Blender glTF exporter)
- **Target File Size:** `< 3–5 MB` per model (keep total hero download fast for international visitors)
- **Textures (embedded 2K WebP/PNG):**
  - **Albedo / BaseColor** (sRGB) — natural brown colour variation, husk weathering, zero flat stripes
  - **Normal Map** (Linear, OpenGL tangent space)
  - **Roughness Map** (Linear) — natural matte husk (`0.82–0.96`), slightly smoother worn endocarp shell (`0.68–0.85`)
  - **Ambient Occlusion (AO)** (Linear) — packed in `ORM` (`R=AO, G=Roughness, B=Metalness`)
  - **Optional Displacement / Bump** baked into normal map for WebGL performance
- **Polygon Budget:** `15k – 60k` triangles per asset (decimated cleanly from high-poly photogrammetry scan)
- **Transform:** Apply Scale & Rotation (`Ctrl+A` in Blender), origin at bounding-box center, facing `+Z`

---

## Quick Verification Command

After copying `.glb` files into `public/models/`, reload `http://localhost:3000/` — the hero scene automatically detects them via `HEAD /models/*.glb` and switches immediately from the awaiting-asset state to your real photogrammetry models.
