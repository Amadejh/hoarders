# Build phases

Paste one phase prompt into Claude Code at a time (or just say **"do the next phase"** — Claude reads
`docs/PROGRESS.md` and picks it up). Each phase ends with a playable build and a git commit.
Test it yourself before moving on; tell Claude what feels off while that phase is still fresh.

---

## Phase 0 — Project skeleton
> Read CLAUDE.md, docs/GDD.md and docs/PHASES.md. Do Phase 0.

- Verify Unity MCP connection (read the Console). Init git in the repo root with a Unity `.gitignore` and
  Git LFS for `*.fbx *.png *.wav *.psd *.tga *.blend` etc.
- Install packages: Input System, Cinemachine 3, AI Navigation, Splines, ProBuilder, Newtonsoft JSON,
  Unity Test Framework (URP is already in the template).
- Folder structure + assembly definitions (`Hoarders.Runtime`, `Hoarders.Editor`, `Hoarders.Tests`).
- `Boot` scene with `Game` service locator, `GameState` + `SaveSystem` (JSON, versioned), time-of-day clock.
- All ScriptableObject definition classes + `Hoarders/Data/Rebuild All` editor menu that fills them with the
  prototype's data (tools, trash, bulky, valuables, crime items, props, shop items, furniture, clothes,
  hairstyles, beards, ads, weather types).
- Edit-mode tests for the economy formulas (payMult, offersMax, siteScore, adPower, raid chance, comfort).
- Graphics baseline: URP asset with SSAO, bloom, tonemapping (ACES or Neutral), soft shadows, 4 cascades.
- **Done when:** project compiles clean, tests pass, data assets exist and match the prototype.

## Phase 1 — Player, cameras, hands
- CharacterController FPS movement (walk/sprint/jump, head bob, footsteps), mouse look, pause menu.
- Cinemachine first-person + third-person (V toggle, shoulder cam with collision).
- Interaction raycast + prompt UI ("E Talk to client"), hotbar 1–4/1–6, tool switching.
- First-person **rigged arms** (from the character pack, or a dedicated FPS arms asset) with gloves; grip
  poses + use animations per tool (pick, scrub, sweep, vacuum, spray). This replaces the prototype's hand —
  it must look good.
- Grey-box test scene with a room to walk around.
- **Done when:** movement feels smooth, no jitter at any frame rate, both views work, hands look right.

## Phase 2 — Cleaning core
- One test job house interior. Spawn mess from `PropertyDef` + dirt level (prototype `spawnJob`).
- Trash physics props + pickup into bag (bag capacity, full warning), grabber reach.
- Stains (decals, scrubbing lowers opacity, particles, sound), dust piles (sweep shrinks), shop-vac cone,
  pressure-washer spray VFX.
- Bulky carry (slow without dolly, dolly required for fridge/washer), drop with G.
- Valuables with sparkle → Finds / cash. Clean % (`jobStats`), job card HUD, client talk at ≥ 90 %, pay +
  spotless bonus.
- **Done when:** a full job can be completed and paid in the test house.

## Phase 3 — Phone + HUD
- UI Toolkit phone (bottom-right, compact), opens with Tab, player keeps moving, free cursor + RMB look.
- Apps: Gigs, ToolDepot, Van, Nestly (stub), Camera (stub), SiteForge (stub), BuzzAds (stub), Weather (stub),
  Flipr, Maps (stub), Bank, Settings. Offer generation (`genOffer`, `refillOffers`).
- HUD: money, clock, popularity/heat, compass with waypoint, job card, bag bar, hotbar, toasts, modals.
- **Done when:** accept a job on the phone → do it → get paid → buy a tool → it's in the hotbar.

## Phase 4 — Van
- Drivable van (enter at front, exit E), arcade handling, camera, speedometer, headlights, brake lights.
- Back doors: empty bag into cargo, load bulky. Cargo capacity + upgrades, engine upgrades, paint, tow.
- City Dump unload zone. Branded livery with the business name.
- **Done when:** drive to the job, load everything, drive to the dump, unload.

## Phase 5 — The town
- Import the art packs (see START_HERE.md). Rebuild the prototype's town layout (p3_world.js ROADS + p4_town.js)
  with spline roads, sidewalks, river, bridges, pond, hills (Terrain), park, downtown, trailer park, dump,
  dockside, motel, billboard.
- All 8 job properties with furnished interiors and the player's apartment building.
- Physical shops: ToolDepot (pickup counter), Threads, Barber (enter, interact).
- Street lamps along roads, parked cars, fences, mailboxes, benches, trees, bushes.
- Bake NavMesh for sidewalks; occlusion culling; LODs.
- **Done when:** whole town is drivable and every job house works end-to-end.

## Phase 6 — Living world
- Day/night cycle (sun, moon, stars, sunsets), window lights at night, street lamps on at dusk.
- Weather system with forecast queue + blended transitions: clouds, rain (particles + splashes + wet roads),
  storm (lightning + thunder), fog. Weather app real.
- Pedestrians with modular characters + smooth locomotion blend tree, chatting pairs, crossing roads.
- Traffic on spline lanes, stopping for player/van, honking.
- Grass (terrain details or instanced), wind on trees, birds, butterflies, ambient audio mixer.
- **Done when:** the town feels alive at noon, sunset, night, and in a storm, at 60 fps.

## Phase 7 — Business: photos, website, ads, crime
- Camera app: capture to RenderTexture → PNG on disk, auto-tags, gallery.
- SiteForge builder + live preview + publish; site score. BuzzAds campaigns + in-world billboard texture.
- Popularity effects. Crime offers, contact NPC, evidence items, heat, report-to-police, morning raid with
  police cars/officers outside the apartment, fine, confiscation.
- **Done when:** every number matches GDD §7–8 and the tests still pass.

## Phase 8 — Characters & style
- Modular character (body, height, skin, eyes, hair, beard, clothing slots, accessories) used for player and NPCs.
- New-game character creator with live rotating preview. Threads shop, Barber, home closet.
- Third-person avatar wears the outfit and holds tools.
- **Done when:** you can make a character, buy clothes/haircut, see them in third person and on NPCs.

## Phase 9 — Apartment
- Furniture placement mode (ghost, rotate, snap, validity), Nestly shop, wall paint, floors, comfort + rested
  bonus, sleep/pass-out, closet.
- **Done when:** buy, place, move and sell furniture; comfort affects next day.

## Phase 10 — Polish & ship
- Main menu (continue/new/settings/quit), settings (graphics presets, resolution, FOV, sensitivity, key
  rebinding, volume sliders), audio pass (music optional), tutorial hints for the first job.
- Juice: tool impact particles, satisfying pickup sounds, screen-shake on bulky drops, UI animations.
- Performance pass with the Profiler; fix spikes. Windows x64 IL2CPP build to `Builds/Windows/`.
- **Done when:** `Builds/Windows/Hoarders.exe` runs from a fresh folder.
