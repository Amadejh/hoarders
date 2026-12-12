# Hoarders

A first-person cleaning sim. You run a one-person clean-out business in a small riverside town: clients text you on your phone, you drive your van to hoarder houses, bag the trash, haul out bulky items, find valuables and grow the business.

> **Work in progress.** This game is still early in development and far from finished. The browser prototype is playable but rough, and the PC version in Unity is only in phase 1 of an 11-phase plan (phases 0–10).

## Play the prototype

**[Play it in the browser](https://amadejh.github.io/hoarders/play/)** (GitHub Pages). The browser prototype (Three.js) is a single file, [`play/index.html`](play/index.html), so you can also download it and open it locally.

## How it's built

I direct the work and an AI agent (Claude Code) writes the code. In the Unity version, the agent also drives the Unity editor through an MCP bridge: it creates objects and scenes, enters Play mode and reads the console after every change. [`CLAUDE.md`](CLAUDE.md) holds the rules it follows.

## What's in this repo

| Path | Contents |
| --- | --- |
| [`play/`](play) | playable browser prototype |
| [`prototype-source/`](prototype-source) | prototype source, split by system (engine, world, town, people, vehicles, items, game logic, UI) |
| [`docs/GDD.md`](docs/GDD.md) | game design document: every system and number |
| [`docs/PHASES.md`](docs/PHASES.md) | 11-phase plan for the Unity PC port |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | current status of the port |
| [`unity/Scripts/`](unity/Scripts) | C# scripts of the Unity version (core, save system, economy, player, tools, UI) |
| [`unity/Tests/`](unity/Tests) | edit-mode tests: formulas, save/load and corruption recovery, data matching the prototype |

The full Unity project (scenes, assets, settings) isn't included here, only its scripts and tests.

## Unity version so far

- Save system with versioned migrations, atomic writes and recovery from a corrupt save
- Game clock, economy formulas and all game data ported from the prototype as ScriptableObjects
- First-person player with movement, camera, tool belt and interaction
- Automated tests for formulas, saving and data
