# Hoarders — Game Design Doc (Unity PC port)

Source of truth for the port. The browser prototype (v3) lives in `prototype-source/` — when a number,
name or behaviour here is unclear, read the matching JS file there and copy it. The prototype's file map:

| File | What's in it |
|---|---|
| `p1_head.html` | HUD, phone shell, modal and start-screen markup + all CSS (use it as the UI look reference) |
| `p2_engine.js` | Utilities, procedural textures, materials, lights, sky |
| `p3_world.js` | Save state shape, terrain, road splines, river/bridges, building generator, **PROPS (job houses)**, HOME |
| `p4_town.js` | Town layout, shops (ToolDepot, Threads, Barber), billboard, trailer park, dump, park, trees, lamps |
| `p4b_people.js` | Human builder, **look/customisation data, HAIRSTYLES, BEARDS, CLOTHES**, walkers |
| `p4c_vehicles.js` | Car types, van, traffic AI on road graph, police raid scene |
| `p4d_life.js` | Grass, **weather types + forecast queue**, rain, street lamps, birds/butterflies |
| `p5_items.js` | **TRASH, BULKY, VALUABLES, CRIME items, TOOLS, FURN catalog**, wall/floor/van paints, hand rig |
| `p6_game.js` | Runtime: economy formulas, offers, jobs, tools, interaction, van, raid, sleep/newDay, sky update |
| `p7_ui.js` | Phone apps, SHOP, ADS, SiteForge, style/creator modals, minimap, boot |

`index.html` in the same folder is the full playable build — open it in a browser to see any behaviour live.

---

## 1. Pitch
First-person (toggle third-person) cleaning sim. You run a one-person clean-out business in a small, hilly
riverside town. Clients text you through your **smartphone**; you drive your **van** to hoarder houses, bag
trash, scrub stains, sweep dust, haul bulky junk, find valuables to flip, and get paid. Money buys better
**tools**, van upgrades, a nicer **apartment**, clothes and haircuts. Shady clients offer crime-scene cleanups
for big cash — skip reporting them to the police and you risk a **raid**.

Look: **Schedule I** (Unity, stylised low-poly but detailed: soft lighting, chunky readable shapes,
clean colours, gentle bloom). Not voxel, not ultra-low-poly.

## 2. Core loop
1. Morning: open phone → **Gigs** → read offers (client, message, address, dirt level, pay).
2. Accept → waypoint set → walk to van → drive to the house.
3. Clean: trash into **bag** (empty into van cargo), scrub **stains**, sweep **dust**, carry **bulky** items to
   the van (dolly needed for fridges/washers), pocket **valuables**.
4. ≥ 90 % clean → talk to client outside → paid `pay × clean%` (+15 % spotless bonus at 100 %).
5. Van full → drive to **City Dump** to unload. Sell valuables on **Flipr**.
6. Spend money (tools, gear, van, furniture, clothes, ads, website). Sleep at home → next day.
7. Must sleep before 02:00 or you pass out and wake at 09:00.

## 3. Player & controls
| Key | Action |
|---|---|
| WASD / Shift / Space | Move / sprint / jump |
| Mouse | Look. While the phone is open the cursor is free for tapping; hold RMB to look around (see §9) |
| LMB (hold) | Use tool |
| E | Interact (doors, client, van door, van front = drive, shops, bed, closet, evidence) |
| G | Drop carried bulky item |
| 1–4 (1–6 with Tool Belt XL) | Tool hotbar |
| Tab | Phone open/close |
| C | Snap photo (when Camera app open) |
| V | First / third person |
| F | Headlamp (if owned) |
| Esc | Pause menu |

- Third person: over-the-shoulder camera with collision; avatar holds the current tool.
- First person: visible gloved arms/hands holding the tool (proper rigged hands, grip poses per tool).
- Walk speed ~4.2 m/s, sprint ~6.5 m/s. "Well rested" multiplies speed and tool speed (see §11).

## 4. Tools (p5_items.js `TOOLS`, prices in p7_ui.js `SHOP`)
| Tool | Price | Reach | Behaviour |
|---|---|---|---|
| Hands | start | 2.4 m | Pick trash (0.28 s cooldown), carry bulky |
| Sponge | start | 2.3 m | Scrub stains, power 1, radius 0.5 |
| Broom | start | 2.6 m | Sweep dust, power 1.3, radius 0.85 |
| Grabber Stick | $180 | 4.2 m | Pick trash, 0.12 s cooldown |
| Mop & Bucket | $140 | 2.9 m | Stains, power 2.6, radius 0.85 |
| Shop-Vac | $550 | 3.8 m | Hold: sucks dust + small trash in a cone |
| Pressure Washer | $1,200 | 5.5 m | Stains + dust, power 6, radius 1.35, spray VFX |

Gear: Hand Truck Dolly $220 (carry bulky at full speed; required for Dead Fridge/Busted Washer), Headlamp $80,
Tool Belt XL $350 (hotbar 4→6), Clutter Radar $300 (job card points to nearest mess),
Heavy-Duty Bags $90 (bag 15→28), Contractor Bags $320 (bag 45).

## 5. Mess types (p5_items.js)
- **Trash** — 15 types (soda can, bottle, paper, pizza box, takeout, newspaper stack, cardboard box, garbage bag,
  banana peel, clothes pile, shoe, plastic bag, magazines, coffee cup, chip bag). Each has `vol` (bag units)
  and spawn weight. In Unity: **physics props** (Rigidbody) — they tumble, stack, can be kicked and thrown.
- **Bulky** — mattress 18, broken chair 6, CRT TV 8, tire 5, rolled carpet 10, moldy armchair 12,
  dead fridge 22 (dolly), busted washer 16 (dolly). Carried in front of you (slow without dolly),
  loaded into the van's back.
- **Stains** — URP **Decal Projectors** on floors/walls; scrubbing lowers their opacity to 0.
- **Dust piles** — mesh mounds that shrink as swept.
- **Valuables** — watch $180–420, film camera $90–260, comic $120–600, coin jar $40–160, vinyl $60–300,
  console $150–380, gold ring $200–700, envelope of cash $50–300 (cash goes straight to money). Sparkle VFX.
  Others go to **Finds** → sell on Flipr.
- **Crime items** (crime jobs only): broken glass, bleach jug, and **evidence** (burner phone, torn ledger,
  ski mask, rope, mystery duffel bag — red outline when looked at).
- Amount scales with house area × dirt level (`spawnJob` in p6_game.js: trash ≈ area × 0.62 × dirtMult,
  dirtMult = [0.7, 1, 1.35]).

Clean % = weighted share of removed mess (see `jobStats` in p6_game.js).

## 6. Job houses (p3_world.js `PROPS`)
| Id | Name | Tier | Base pay |
|---|---|---|---|
| maple | 12 Maple Lane | 1 | $210 |
| trailer | Lot 4, Sunny Acres | 1 | $180 |
| duplex | 8 South Rd | 2 | $430 |
| birch | 7 Oak St | 2 | $480 |
| elm | 31 Elm Court | 3 | $960 |
| mansion | Hilltop Manor | 4 | $2,200 |
| motel (crime only) | Lucky Star Motel, Rm 6 | 2 | $520 |
| warehouse (crime only) | Dockside Warehouse | 3 | $900 |

Tier unlock: tier = 1 + (jobs ≥ 2) + (jobs ≥ 5) + (jobs ≥ 9). Each house is a real building with a walkable
interior: rooms, inner walls, doors, furniture (furniture blocks mess placement), windows, lights.

## 7. Economy & popularity (p6_game.js top)
- Start money **$150**.
- `popularity (rep)` 0–100, starts 50. `popEff = rep + active ad power + siteScore × 0.15` (clamped).
- `payMult = 0.6 + popEff/100 × 0.8` → normal offer pay = base × (0.7 + 0.3 × dirt) × payMult × rand(0.92–1.12).
- Offer slots by popEff: < 20 → 1, < 45 → 2, < 75 → 3, else 4.
- Finishing a job: +5 rep at 100 %, +3 at ≥ 95 %, else +1.
- New offers each morning; one normal offer carries over.

## 8. Crime jobs & police heat
- After the first finished job each new offer has a 17 % chance (+15 % if your website lists
  "Biohazard & trauma cleanup") of being a crime offer from an **Unknown number**: dark card, pay = base × 3.2.
- Choices: **Take it** (+22 heat) or **Report to police** ($120–220 tip reward, +6 rep, −15 heat).
- Crime site has fewer trash items, blood-like stains, evidence. Contact NPC (hooded, shady) waits outside.
- Taking the cash: +10 heat, +6 per evidence item left, +6 if < 97 % clean.
- Heat labels: < 15 None, < 40 Low, < 70 High, else Extreme. −5 heat per new day.
- Each morning, if heat ≥ 20: raid chance = (heat/100)^1.5 × 0.42.
- **Raid**: fine = max($400, 35 % of money) (money can go negative = debt), all unsold Finds confiscated,
  −30 popularity, heat reset to 12, police cars with flashing lights + officers outside your apartment for
  that day, siren, modal explaining what happened.

## 9. Smartphone UI
Compact phone in the bottom-right (~270 px wide at 1080p, rounded, notch, status bar with time and money).
**Player keeps moving while it's open (WASD).** The cursor is free to tap phone buttons; hold **right mouse**
to look around without closing it — this is the prototype's model, keep it. Apps:

| App | Purpose |
|---|---|
| Gigs | Offers (normal + crime), accept/report, active job, popularity/heat summary |
| ToolDepot | Buy tools, gear, bag upgrades (delivered to van) |
| Van | Find van, tow home $50, cargo upgrades ($450 → 180, $1,400 → 320), engine ($600, $1,500), paint $80 |
| Nestly | Apartment: buy furniture, wall paint $60, floors $150 |
| Camera | Photo mode; C snaps; auto-tags BEFORE (< 30 % clean on job), AFTER (≥ 90 %), PROGRESS, GENERAL; gallery max 18 |
| SiteForge | Business website builder (name, tagline, theme colour, layout clean/bold/classic, services, gallery from photos), preview, publish $150; **site score 0–100** |
| BuzzAds | Ad campaigns: Flyer $120/2 days/power 6, Social $350/3 days/14 (photo), Billboard $1,200/5 days/26 (photo, shows on the in-world billboard). Power scales with photo quality, before/after pairs and site score |
| Weather | Current conditions, temperature, wind, rain %, 4-step forecast |
| Flipr | Sell found valuables |
| Maps | Town map with markers; tap to set waypoint |
| Bank | Balance, transaction log (last 25) |
| Settings | Sensitivity, view, graphics, save/load |

Site score formula is in `siteScore()` (p6_game.js). Ad power formula is `adPower()` (p7_ui.js).

## 10. Van
Drivable (WheelCollider or arcade raycast car), enter at the **front**, exit with E. Top speed 17/24/31 m/s by
engine level. Cargo capacity 100/180/320. Back doors: empty bag into cargo, load bulky items.
Headlights at night, brake lights, indicators optional. Branded livery (business name), roof ladder.
Collides with traffic and props. Tow service if stuck.

## 11. Apartment (HOME)
Small flat in "Maplewood Apts" on the main road. Bed (sleep), closet (outfits), bathroom, kitchen corner.
Furniture catalog (p5_items.js `FURN`, 25 items $40–$1,200, each has a comfort value `c`): placement mode with
ghost preview, R rotate, valid/invalid tint, can't overlap or block the closet. Wall paints and floors.
**Comfort** = Σ furniture comfort (+3 custom wall, +3 custom floor). Rested bonus next day:
≥ 80 → +25 %, ≥ 45 → +15 %, ≥ 20 → +8 %.

## 12. Character & style
- **Creator** on new game: body (masc/fem build), height, skin tone, eye colour, hairstyle + colour, beard,
  starting outfit.
- **Threads** clothing store (physical shop in town): tops, pants, shoes, hats, glasses, accessories with colours
  (catalog `CLOTHES` in p4b_people.js, $20–$300; hazmat suit $250, respirator $120, gold chain $300).
  Bought items go to the wardrobe.
- **Barber** (physical shop): 10 hairstyles ($25–$90), hair colours, beards (none/stubble/full/mustache/goatee).
- **Closet** at home: change between owned items for free.
- NPCs use the same modular character system with random looks.

## 13. Town (p3_world.js ROADS + p4_town.js)
Organic, **non-grid** layout: curved main road, ring road, lake road, cul-de-sacs (Maple, Hill), a river with
road bridges and a pond, hills, a park, a downtown strip of shops (ToolDepot, Threads, Barber, pawn shop, diner,
etc.), Sunny Acres trailer park on a dirt road, the fenced City Dump, Dockside warehouse, motel on the east road,
the big downtown billboard. Parked cars, trees (leafy + pine), bushes, fences, mailboxes, benches, street lamps
along every road, sidewalks. Rebuild it at ~1.2× scale with proper modular assets.

## 14. World life
- **Day/night**: 1 in-game minute ≈ 1 real second at day speed (tweak in settings). Sun/moon, sky gradient,
  stars, warm sunsets. Interior/house windows light up at night.
- **Street lamps** switch on at dusk (real point/spot lights near the player, emissive bulbs + light pools
  further away).
- **Weather**: clear, partly cloudy, overcast, rain, storm (lightning flash + thunder), fog. Forecast queue
  (`state.wx.q`) with blended transitions; wet roads (higher smoothness) during/after rain.
- **Pedestrians**: walk sidewalks, cross roads, some stand chatting in pairs; smooth blended walk/idle animations.
- **Traffic**: cars drive the road network, stop for the player/van, brake lights.
- Birds, butterflies, wind-swaying grass and trees, ambient audio (birds day, crickets night, rain, wind).

## 15. HUD
Money (top-left, red if negative), day · time · weather · temperature, popularity + heat, key hints,
compass strip (top-centre) with waypoint marker, job card (top-right: address, % clean, remaining counts,
evidence count for crime jobs), bag bar + hotbar (bottom-centre), **round minimap bottom-left** rotating with
the player (van, job, shops, waypoint), van speedometer + cargo bar while driving, toasts.

## 16. Save
JSON in `Application.persistentDataPath/Saves/slot1.json`, schema mirrors `newState()` in p3_world.js
(money, day, time, rep, heat, owned tools, hotbar, bag/cargo/engine levels, furniture, walls/floor, look,
wardrobe, photos (PNG files next to the save), site, ads, weather, offers, active job, finds, log, settings).
Autosave on sleep, job finish, purchases. Versioned; migrate old versions.
