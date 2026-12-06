# CLAUDE.md — Hoarders (Unity PC game)

You are building **Hoarders**, a PC cleaning-sim, in **Unity 6.3 LTS + URP**, ported from a working browser
prototype. Amadej directs; you write all code and drive the editor. Keep explanations short and act.

## Where things are
- `HoardersPC/` — the Unity project (not in this repo; its scripts and tests are mirrored in `unity/`). All game content goes in `HoardersPC/Assets/_Game/`.
- `docs/GDD.md` — the design doc. **Source of truth for features and numbers.**
- `docs/PHASES.md` — the build plan. Work one phase at a time, in order.
- `docs/PROGRESS.md` — you maintain this: phase status, what's done, known issues, next step. Read it first
  every session, update it before you stop.
- `prototype-source/` — prototype source (JS) + playable `index.html`. Port behaviour and data from it;
  don't port its rendering code (it's Three.js — rebuild visuals the Unity way).

## Tools
- **Unity MCP** (MCP for Unity) is connected: use it to create/modify GameObjects, scenes, prefabs, materials,
  run menu items, enter/exit Play mode and **read the Console**. If it isn't responding, tell Amadej to open
  the Unity editor and click *Start Server* in `Window > MCP for Unity`.
- Write C# with your normal file tools; then let Unity recompile and **read the Console** before going on.

## Non-negotiable workflow
1. Before coding a feature, re-read its GDD section and the matching prototype function.
2. After every change: wait for recompile → read Console → **0 errors** (fix warnings you caused).
3. After each feature: enter Play mode via MCP, exercise it, read Console, exit Play mode.
4. Never leave the project in a non-compiling state at the end of a turn.
5. Commit to git after each finished feature (`git add -A && git commit -m "<phase>: <feature>"`).
6. Update `docs/PROGRESS.md`. When a phase is done, list how Amadej can test it in-game (keys, where to go).

## Architecture
- Namespaces `Hoarders.*`. Folders under `Assets/_Game/`: `Scripts/{Core,Player,Tools,Cleaning,Jobs,Economy,
  Phone,Van,World,Life,Characters,Apartment,UI,Save,Editor}`, `Data/`, `Prefabs/`, `Scenes/`, `Materials/`,
  `Art/` (imported packs stay in their own folders under `Assets/ThirdParty/`).
- **Data in ScriptableObjects** (`ToolDef`, `TrashDef`, `BulkyDef`, `ValuableDef`, `PropertyDef`, `ShopItemDef`,
  `FurnitureDef`, `ClothingDef`, `HairstyleDef`, `AdDef`, `WeatherDef`). Create/refresh them from an editor
  script (`Hoarders/Data/Rebuild All`) whose values are copied from the prototype, so data stays reviewable as code.
- One `GameState` plain C# class (serialisable) = the save. Systems read/write it; UI observes events.
  No static mutable singletons except a thin `Game` service locator set up in the bootstrap scene.
- Scenes: `Boot` (services, persistent), `Town` (the whole open world incl. job-house interiors), `MainMenu`.
  Interiors are part of the town (no loading screens), like the prototype.
- Input: **Input System** package with an `.inputactions` asset (rebindable). Cameras: **Cinemachine 3**.
  UI: **UI Toolkit** (UXML/USS) for HUD, phone, menus and modals — keep styling close to the prototype CSS in
  `prototype-source/p1_head.html`. Fonts: Lilita One (headings) + Nunito (body), both OFL from Google Fonts.
- Physics: trash = Rigidbody props (sleep when settled, pooled). Player = CharacterController. Van = WheelColliders
  (or a tuned raycast car if WheelColliders feel bad — keep it arcadey and fun).
- Pedestrians: NavMesh (AI Navigation package) on sidewalk areas. Traffic: Splines package lanes + simple
  car-following and stop logic.
- Stains: URP Decal Projectors. Day/night: rotate a single directional sun light + sky/fog/ambient gradients;
  street lamps use a pool of nearest real lights + emissive bulbs + light-pool decals.
- Save: JSON (Newtonsoft via `com.unity.nuget.newtonsoft-json`) to `persistentDataPath/Saves/`.

## Look (Schedule I style)
Stylised, chunky, clean colours, soft shadows, light bloom, mild colour grading, SSAO. Low-poly but **not**
crude: bevelled edges, decent silhouettes, real proportions on people. Prefer the CC0/purchased asset packs
in `Assets/ThirdParty/` over code-generated meshes; use ProBuilder or code meshes only for one-offs (roads,
terrain trims, decals). Use flat-shaded/gradient-atlas materials, one shared atlas where possible.

## Performance target
60 fps at 1080p on an RTX laptop GPU (Amadej's Lenovo LOQ). Use static batching, GPU instancing for grass/props,
LOD groups on buildings/trees, occlusion culling, a light pool (max ~8 real lights near the player), shadow
distance ~60 m. Profile at the end of each world-heavy phase.

## Style of work
- Small, compiling steps. Don't rewrite working systems without reason.
- If a phase needs an asset Amadej must download (e.g. a pack from kenney.nl or quaternius.com), say exactly
  which one and where to put it, use a placeholder meanwhile, and keep going.
- Ask Amadej only for decisions that change the design; otherwise follow the GDD and decide.
