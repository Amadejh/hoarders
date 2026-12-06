# Progress

Claude Code keeps this file up to date. Read it first every session.

| Phase | Status |
|---|---|
| 0 Skeleton | done |
| 1 Player, cameras, hands | built + reviewed; waiting on a rigged FPS-arms asset |
| 2 Cleaning core | not started |
| 3 Phone + HUD | not started |
| 4 Van | not started |
| 5 Town | not started |
| 6 Living world | not started |
| 7 Business & crime | not started |
| 8 Characters & style | not started |
| 9 Apartment | not started |
| 10 Polish & ship | not started |

## Phase 0 — what exists
- Git repo at `Hoarders/` (Unity `.gitignore`, LFS for meshes/textures/audio/fonts). Review findings go to `docs/ISSUES.md`.
- Packages: Input System 1.20, Cinemachine 3.1.8, AI Navigation 2.0, Splines 2.9.2, ProBuilder 6.1.4,
  Newtonsoft JSON 3.2.2, Test Framework 1.6, URP 17.3, MCP for Unity.
- Assemblies: `Hoarders.Runtime` (`_Game/Scripts`), `Hoarders.Editor` (`_Game/Scripts/Editor`), `Hoarders.Tests` (`_Game/Tests`).
- `Core/`: `Game` (service locator), `GameBootstrap` (Boot scene, DontDestroyOnLoad, loads `slot1` or new state),
  `GameState` (the save, mirrors prototype `newState()`), `GameClock` (1 game-min per real sec × `settings.daySpeed`,
  `PassedOut` event at 02:00), `GameDatabase` + `Def` base.
- `Save/SaveSystem`: JSON → `persistentDataPath/Saves/<slot>.json`, atomic write + `.bak`, versioned with a
  `Migrations` table; refuses newer-version saves.
- `Economy/Formulas`: popEff, payMult, offersMax, siteScore, adPower, offer pay, payout, rep, heat, raid chance/fine,
  comfort, rested, capacities, tier unlock. Uses JS-style rounding.
- Defs: Tool, Trash (incl. crime/evidence), Bulky, Valuable, Property (8 jobs + home), ShopItem (ToolDepot + van
  upgrades), Ad, Furniture, Paint (wall/floor/van), Clothing, Hairstyle (incl. beards), Weather.
  **Hoarders > Data > Rebuild All** regenerates all 168 assets in `_Game/Data/` from `Editor/DataRebuilder.cs`.
- Graphics: PC URP asset — SSAO, soft shadows (high), 4 cascades, shadow distance 60 m, HDR. Boot scene has a global
  volume (`_Game/Settings/HoardersVolumeProfile`): bloom, ACES tonemapping, light colour grading, vignette.
- Tests: 74 edit-mode tests (formulas, save round-trip/migration/corruption recovery, data matches prototype) — all pass.
- Save safety: a corrupt save is renamed to `<slot>.json.corrupt-<time>.json` and the `.bak` is loaded instead.
  Only parse/data errors count as corrupt. Anything else (newer version, migration failure, locked/unreadable file,
  or a corrupt file that can't be renamed) leaves the file untouched and **locks** the slot (`SaveSystem.IsLocked`, `Save` throws). Autosave callers (Phase 2+) must check `IsLocked`.
- `Rebuild All` owns everything under `_Game/Data/`: hand-made assets there get deleted (logged). Put manual data elsewhere.

## How to test Phase 0
- Open `Assets/_Game/Scenes/Boot.unity`, press Play → Console shows `[Hoarders] Boot ok. Day 1 07:00, $150.`
- *Window > General > Test Runner > EditMode > Run All* → 74 green.
- *Hoarders > Data > Rebuild All* → regenerates the data; browse `Assets/_Game/Data/`.

## Phase 1 — what exists
- `Player.prefab` (built by **Hoarders > Build > Player Prefab** from `Editor/PlayerBuilder.cs`):
  CharacterController movement (walk 4.2, sprint 6.5 in any direction, jump 5.2, gravity 16, × `rested`), mouse look,
  head bob, synthesised footsteps; Cinemachine 3 first-person camera (hard lock) + third-person shoulder camera
  (0.45 m right, 3.1 m back, obstacle avoidance), V toggles, saved in `settings.view`.
- Input: `_Game/Input/HoardersControls.inputactions` (rebindable). `PlayerControls.SetBlocked(owner, on)`: each overlay
  blocks gameplay input for itself (pause now, phone/modals later).
- Interaction: `Interactable` base (Prompt + Interact, reach from the eye), `PlayerInteractor` centre ray (7 m FP / 13 m TP),
  HUD prompt "[E] Open door". `Door` (won't swing through the player), `TalkTarget` (speaker toasts).
- Hotbar: `ToolBelt` (1–4, 1–6 with belt, wheel skips empty slots, LMB use, `Picked` event at tool cooldown for Phase 2).
- First-person viewmodel: overlay camera (layer `Viewmodel`, FOV 55) + procedural motion (idle, walk sway, look lag,
  lower/raise on switch, use animation per `ToolDef.useAnim`: pick/scrub/sweep/vacuum/spray). Tool models per tool id.
- HUD (UI Toolkit, `_Game/UI/Hud.uxml/.uss`, Lilita One + Nunito ExtraBold): crosshair, prompt, hotbar, toasts
  (info/good/bad/gold, one per channel). Pause menu (Esc; also opens on alt-tab): sensitivity, volume, view,
  Resume (saves changed settings), Save & quit (warns if the save fails).
- `Game.Slot` + `Game.TrySave()`. Loads normalise `hotbar` to 6 slots with hands in slot 0.
- `TestRoom.unity` (**Hoarders > Build > Test Room**): grey-box room with door, client, stairs, ramp, crates, pillar.
- Tests: 85 edit-mode (adds hotbar normalisation + slot cycling).

## How to test Phase 1
Open `Assets/_Game/Scenes/TestRoom.unity` → Play (click the Game view to capture the mouse).
- WASD / Shift / Space: walk, sprint, jump. Try the stairs (right), ramp (left), crates.
- Look at the purple client → **E** talks. Look at the door → **E** opens/closes (try closing it while standing in the doorway).
- **1–3** or mouse wheel: Hands / Sponge / Broom. **4** says the slot is empty. Hold **LMB**: use animation.
- **V**: third person; walk behind the grey pillar to see the camera pull in.
- **Esc**: pause menu (sliders, view toggle, Resume, Save & quit). Alt-tab also pauses.

## Next step
1. **Arms asset (needed to close Phase 1).** The first-person arms are primitive placeholders, so "hands look right" isn't
   met. Grab a rigged first-person arms pack (e.g. a free "FPS arms" pack from the Unity Asset Store or the arms of
   Quaternius *Ultimate Modular Men*) into `Assets/ThirdParty/`; Claude swaps it into `Viewmodel` (the driver stays).
2. Then Phase 2 — cleaning core.

## Known issues
- Deferred from the Phase 1 review: hotbar tool icons (Phase 3, with the HUD icon set), UI click/footstep sound
  assets (Phase 10 polish; footsteps are synthesised for now), real pause-card drop shadow (USS has no box-shadow;
  faked with a darker bottom edge), per-surface footsteps (Phase 5).
- MCP screenshots of the Main Camera don't show the URP camera stack; render through `RenderPipeline.SubmitRenderRequest` to check the real view.
- Console shows "ScriptableSingleton already exists" on domain reload — comes from a package (present before any
  game code), harmless.
- `GameClock.PassedOut` fires whenever time is ≥ 02:00 (also right after load); the Phase 9 sleep system must subscribe and reset time.
- Offer text banks (client names, messages) are not data yet — added with `genOffer` in Phase 3.
