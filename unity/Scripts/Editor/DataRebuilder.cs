using System;
using System.Collections.Generic;
using System.Linq;
using Hoarders.Apartment;
using Hoarders.Characters;
using Hoarders.Cleaning;
using Hoarders.Core;
using Hoarders.Economy;
using Hoarders.Jobs;
using Hoarders.Tools;
using Hoarders.World;
using UnityEditor;
using UnityEngine;

namespace Hoarders.Editor
{
    /// <summary>
    /// Creates/refreshes every data asset from the tables below. Values are copied from reference/browser-build
    /// (file noted per table) so the data stays reviewable as code. Assets not listed here are deleted.
    /// </summary>
    public static class DataRebuilder
    {
        public const string Root = "Assets/_Game/Data";
        public const string DatabasePath = Root + "/GameDatabase.asset";

        static readonly HashSet<string> Written = new();

        [MenuItem("Hoarders/Data/Rebuild All")]
        public static void RebuildAll()
        {
            Written.Clear();
            var db = AssetDatabase.LoadAssetAtPath<GameDatabase>(DatabasePath);
            if (db == null) { EnsureFolder(Root); db = ScriptableObject.CreateInstance<GameDatabase>(); AssetDatabase.CreateAsset(db, DatabasePath); }

            db.tools = Tools();
            db.trash = Trash();
            db.bulky = Bulky();
            db.valuables = Valuables();
            db.properties = Properties();
            db.shopItems = Shop();
            db.ads = Ads();
            db.furniture = Furniture();
            db.paints = Paints();
            db.clothing = Clothing();
            db.hairstyles = Hairstyles();
            db.weather = Weather();
            EditorUtility.SetDirty(db);

            int removed = RemoveStale();
            AssetDatabase.SaveAssets();
            Debug.Log($"[Hoarders] Data rebuilt: {Written.Count} assets ({removed} stale removed).");
        }

        // ---------- p5_items.js TOOLS
        static List<ToolDef> Tools()
        {
            ToolDef T(string id, string n, string sh, ToolKind k, float reach, float cd = 0, float power = 0, float radius = 0, MessTarget t = MessTarget.None, UseAnim anim = UseAnim.Pick) =>
                Upsert<ToolDef>("Tools", id, n, a => { a.shortName = sh; a.kind = k; a.reach = reach; a.cooldown = cd; a.power = power; a.radius = radius; a.targets = t; a.useAnim = anim; });
            return new()
            {
                T("hands", "Hands", "Hands", ToolKind.Pick, 2.4f, cd: .28f),
                T("grabber", "Grabber Stick", "Grabber", ToolKind.Pick, 4.2f, cd: .12f),
                T("sponge", "Sponge", "Sponge", ToolKind.Scrub, 2.3f, power: 1, radius: .5f, t: MessTarget.Stain, anim: UseAnim.Scrub),
                T("mop", "Mop & Bucket", "Mop", ToolKind.Scrub, 2.9f, power: 2.6f, radius: .85f, t: MessTarget.Stain, anim: UseAnim.Scrub),
                T("broom", "Broom", "Broom", ToolKind.Scrub, 2.6f, power: 1.3f, radius: .85f, t: MessTarget.Dust, anim: UseAnim.Sweep),
                T("vac", "Shop-Vac", "Shop-Vac", ToolKind.Vac, 3.8f, power: 4, anim: UseAnim.Vacuum),
                T("washer", "Pressure Washer", "Washer", ToolKind.Scrub, 5.5f, power: 6, radius: 1.35f, t: MessTarget.Stain | MessTarget.Dust, anim: UseAnim.Spray),
            };
        }

        // ---------- p5_items.js TRASH + CRIME_TRASH
        static List<TrashDef> Trash()
        {
            TrashDef T(string id, string n, int vol, int w, float s, bool crime = false, bool ev = false) =>
                Upsert<TrashDef>("Trash", id, n, a => { a.volume = vol; a.weight = w; a.size = s; a.crime = crime; a.evidence = ev; });
            return new()
            {
                T("soda_can", "Soda Can", 1, 7, .12f), T("bottle", "Bottle", 1, 5, .14f), T("paper", "Crumpled Paper", 1, 6, .12f),
                T("pizza_box", "Pizza Box", 2, 5, .25f), T("takeout", "Takeout Box", 1, 4, .12f), T("newspapers", "Newspaper Stack", 4, 4, .3f),
                T("cardboard_box", "Cardboard Box", 3, 5, .35f), T("garbage_bag", "Garbage Bag", 5, 5, .35f), T("banana_peel", "Banana Peel", 1, 3, .12f),
                T("clothes_pile", "Pile of Clothes", 3, 4, .3f), T("old_shoe", "Old Shoe", 1, 3, .15f), T("plastic_bag", "Plastic Bag", 2, 4, .18f),
                T("magazines", "Magazine Pile", 3, 3, .25f), T("coffee_cup", "Coffee Cup", 1, 4, .12f), T("chip_bag", "Chip Bag", 1, 3, .14f),
                // crime
                T("broken_glass", "Broken Glass", 1, 5, .14f, crime: true), T("burner_phone", "Burner Phone", 1, 3, .12f, true, true),
                T("torn_ledger", "Torn Ledger", 1, 3, .14f, true, true), T("ski_mask", "Ski Mask", 1, 2, .14f, true, true),
                T("rope", "Coil of Rope", 2, 2, .16f, true, true), T("bleach_jug", "Bleach Jug", 2, 3, .14f, crime: true),
            };
        }

        // ---------- p5_items.js BULKY + CRIME_BULKY
        static List<BulkyDef> Bulky()
        {
            BulkyDef B(string id, string n, int vol, bool dolly = false, bool crime = false, bool ev = false) =>
                Upsert<BulkyDef>("Bulky", id, n, a => { a.volume = vol; a.needsDolly = dolly; a.crime = crime; a.evidence = ev; });
            return new()
            {
                B("mattress", "Stained Mattress", 18), B("broken_chair", "Broken Chair", 6), B("crt_tv", "Old CRT TV", 8),
                B("tire", "Old Tire", 5), B("rolled_carpet", "Rolled Carpet", 10), B("moldy_armchair", "Moldy Armchair", 12),
                B("dead_fridge", "Dead Fridge", 22, dolly: true), B("busted_washer", "Busted Washer", 16, dolly: true),
                B("duffel_bag", "Mystery Duffel Bag", 7, crime: true, ev: true),
            };
        }

        // ---------- p5_items.js VALUABLES
        static List<ValuableDef> Valuables()
        {
            ValuableDef V(string id, string n, int min, int max, bool cash = false) =>
                Upsert<ValuableDef>("Valuables", id, n, a => { a.minValue = min; a.maxValue = max; a.cash = cash; });
            return new()
            {
                V("watch", "Vintage Watch", 180, 420), V("film_camera", "Old Film Camera", 90, 260), V("comic", "Rare Comic Book", 120, 600),
                V("coin_jar", "Jar of Old Coins", 40, 160), V("vinyl", "Signed Vinyl Record", 60, 300), V("console", "Retro Console", 150, 380),
                V("gold_ring", "Gold Ring", 200, 700), V("cash_envelope", "Envelope of Cash", 50, 300, cash: true),
            };
        }

        // ---------- p3_world.js PROPS + HOME
        static InnerWall W(float x1, float z1, float x2, float z2, params float[] gaps)
        {
            var w = new InnerWall { from = new Vector2(x1, z1), to = new Vector2(x2, z2) };
            for (int i = 0; i < gaps.Length; i += 2) w.gaps.Add(new WallGap { pos = gaps[i], width = gaps[i + 1] });
            return w;
        }

        static FurnishSpot F(string id, float x, float z, int r) => new() { furniture = id, pos = new Vector2(x, z), rot = r };

        static List<PropertyDef> Properties()
        {
            PropertyDef P(string id, string n, string num, int tier, int pay, string road, float frac, int side, float setback,
                          float w, float d, float door, string outC, string roof, string inner, string floor, Action<PropertyDef> extra,
                          InnerWall[] walls, FurnishSpot[] furn) =>
                Upsert<PropertyDef>("Properties", id, n, a =>
                {
                    a.number = num; a.tier = tier; a.basePay = pay;
                    a.road = road; a.roadFrac = frac; a.roadSide = side; a.setback = setback;
                    a.absolute = false; a.position = Vector2.zero; a.angle = 0;
                    a.width = w; a.depth = d; a.height = 2.8f; a.doorOffset = door; a.doorWidth = 1.1f; a.stories = 1;
                    a.outerColor = C(outC); a.roofColor = C(roof); a.innerColor = C(inner); a.floorColor = C(floor);
                    a.outerTexture = "plaster"; a.floorTexture = "wood"; a.chimney = false; a.crimeOnly = false; a.isHome = false;
                    a.innerWalls = walls.ToList(); a.furnish = furn.ToList();
                    extra?.Invoke(a);
                });

            return new()
            {
                P("maple", "12 Maple Lane", "12", 1, 210, "maple", .6f, -1, 5, 12, 9, -2, "#e8c27a", "#7b3f2f", "#ddd3bd", "#9a7a58", a => a.chimney = true,
                  new[] { W(2, -4.5f, 2, 4.5f, 2, 1.1f), W(2, -.5f, 6, -.5f, 4, 1.1f) },
                  new[] { F("sofa", -1, -1.5f, 3), F("tv", -5.55f, -1.5f, 1), F("coffee", -3.2f, -1.5f, 1), F("rug", -3.2f, -1.5f, 1), F("shelf", -4, -4.25f, 0), F("counter", 5.68f, 1.5f, 3), F("fridge", 5.6f, 3.7f, 3), F("dtable", 3.6f, 2.9f, 0), F("bed", 4.6f, -3.4f, 0) }),
                P("trailer", "Lot 4, Sunny Acres", "4", 1, 180, "trailer", .6f, -1, 3, 14, 5, 1, "#d3dde1", "#8d9aa1", "#d6cba9", "#8a7e66", a => { a.height = 2.5f; a.outerTexture = "metal"; a.floorTexture = "tiles"; },
                  new[] { W(-3, -2.5f, -3, 2.5f, 0, 1.1f), W(4, -2.5f, 4, 2.5f, .5f, 1.1f) },
                  new[] { F("bed", -5.2f, -1.3f, 0), F("sofa", .5f, -1.95f, 0), F("tv", -1.8f, 2.15f, 2), F("counter", 2.8f, -2.15f, 0), F("fridge", 6.5f, -2.05f, 0), F("stove", 5.3f, -2.15f, 0) }),
                P("duplex", "8 South Rd", "8", 2, 430, "south", .45f, 1, 5, 12, 10, 3, "#9cc5a1", "#3e4a5b", "#e6dcc2", "#6f5a44", null,
                  new[] { W(0, -5, 0, 5, 2, 1.1f), W(-6, -1, 0, -1, -3, 1.1f) },
                  new[] { F("sofa", 3, -4.4f, 0), F("coffee", 3, -3.1f, 0), F("tv", 5.75f, -1.5f, 3), F("armchair", 1, -1.5f, 1), F("counter", 5.68f, 2.6f, 3), F("fridge", 5.6f, 4.35f, 3), F("dtable", -3, 2.6f, 0), F("bed", -3.5f, -3.8f, 0), F("shelf", -5.75f, 3.2f, 1) }),
                P("birch", "7 Oak St", "7", 2, 480, "oak", .55f, 1, 5, 14, 11, 0, "#b6d0e2", "#55413a", "#efe6d4", "#94714f", a => a.chimney = true,
                  new[] { W(-7, 0, 7, 0, -4, 1.2f, 4, 1.2f), W(0, -5.5f, 0, 0) },
                  new[] { F("sofa", -1.8f, .55f, 0), F("coffee", -1.8f, 1.9f, 0), F("tv", -6.65f, 3, 1), F("counter", 6.6f, 3.6f, 3), F("fridge", 6.5f, 1, 3), F("dtable", 3.6f, 3.2f, 0), F("bed", -3.5f, -4.3f, 0), F("wardrobe", -6.6f, -1.5f, 1), F("bed", 3.5f, -4.3f, 0), F("desk", 6.6f, -1.4f, 3) }),
                P("elm", "31 Elm Court", "31", 3, 960, "elm", .5f, -1, 6, 16, 12, 0, "#f1e3cf", "#4a5a6a", "#dfe6e0", "#7a6650", null,
                  new[] { W(-8, 1, 8, 1, -5, 1.3f, 1, 1.3f, 5.5f, 1.3f), W(-2, -6, -2, 1), W(3, -6, 3, 1) },
                  new[] { F("sofa", -3.5f, 1.55f, 0), F("coffee", -3.5f, 2.9f, 0), F("armchair", -6.8f, 3.6f, 1), F("tv", -3.5f, 5.6f, 2), F("counter", 6, 5.6f, 2), F("fridge", 7.55f, 3.4f, 3), F("dtable", 3.8f, 3.4f, 0), F("bed", -5, -4.85f, 0), F("wardrobe", -7.6f, -2, 1), F("shelf", .5f, -5.75f, 0), F("desk", -.6f, -3, 1), F("bed", 5.5f, -4.85f, 0) }),
                P("mansion", "Hilltop Manor", "1", 4, 2200, null, 0, 0, 0, 22, 16, 0, "#efe9df", "#2f3b4a", "#e9e2f0", "#5e4636",
                  a => { a.absolute = true; a.position = new Vector2(95, 111); a.angle = 0; a.height = 3.2f; a.doorWidth = 1.8f; a.chimney = true; },
                  new[] { W(-11, 0, 11, 0, -7.5f, 1.3f, 0, 2, 7.5f, 1.3f), W(-4, -8, -4, 0), W(4, -8, 4, 0), W(-5, 0, -5, 8, 4, 1.2f), W(5, 0, 5, 8, 4, 1.2f) },
                  new[] { F("rug", 0, 4.6f, 0), F("bigplant", -4.4f, 7.4f, 0), F("bigplant", 4.4f, 7.4f, 0), F("sofa", -8, .55f, 0), F("coffee", -8, 1.9f, 0), F("tv", -8, 7.65f, 2), F("armchair", -10.4f, 3.5f, 1), F("dtable", 8, 4.4f, 0), F("counter", 10.6f, 1.4f, 3), F("stove", 10.6f, 3, 3), F("fridge", 10.55f, 6.5f, 3), F("bed", -7.5f, -6.85f, 0), F("wardrobe", -10.6f, -3, 1), F("shelf", -2, -7.75f, 0), F("shelf", -.9f, -7.75f, 0), F("pc", 2, -7.4f, 0), F("bed", 7.5f, -6.85f, 0), F("aquarium", 10.6f, -3, 3), F("arcade", -3.4f, -1, 1) }),
                P("motel", "Lucky Star Motel, Rm 6", "6", 2, 520, "east", .35f, -1, 4, 10, 7, -2, "#e8d4b0", "#8b3a2e", "#d8cfb8", "#7a5a4a", a => { a.crimeOnly = true; a.floorTexture = "fabric"; },
                  new[] { W(2.5f, -3.5f, 2.5f, 3.5f, 1.8f, 1) },
                  new[] { F("bed", -2, -2.4f, 0), F("tv", -4.55f, .6f, 1), F("armchair", .9f, 1.9f, 3), F("lamp", .9f, -3.1f, 0) }),
                P("warehouse", "Dockside Warehouse", "D2", 3, 900, "north", .28f, 1, 5, 18, 12, 0, "#8d9aa1", "#5d636a", "#a9a49a", "#8a857c",
                  a => { a.crimeOnly = true; a.height = 4; a.doorWidth = 1.8f; a.outerTexture = "metal"; a.floorTexture = "concrete"; },
                  new[] { W(-9, -2, -4, -2, -6.5f, 1.1f), W(-4, -6, -4, -2) },
                  new[] { F("desk", -6.5f, -5.4f, 0), F("shelf", -8.5f, -3.2f, 1), F("shelf", 8.5f, -3, 3), F("shelf", 8.5f, -1.7f, 3), F("shelf", 8.5f, -.4f, 3), F("ochair", -6.5f, -4.4f, 2) }),
                P("home", "Your Apartment", "", 0, 0, "main", .585f, 1, 3, 14, 10, 4, "#b5694c", "#4a3b36", "#e8dfcc", "#9b7653",
                  a => { a.isHome = true; a.stories = 3; a.outerTexture = "brick"; },
                  new[] { W(-7, -1.5f, -3, -1.5f, -5, 1), W(-3, -5, -3, -1.5f) },
                  Array.Empty<FurnishSpot>()),
            };
        }

        // ---------- p7_ui.js SHOP + Van app upgrade prices
        static List<ShopItemDef> Shop()
        {
            ShopItemDef S(string id, string cat, string n, int p, string d, bool tool = false, int lvl = 0) =>
                Upsert<ShopItemDef>("Shop", id, n, a => { a.category = cat; a.price = p; a.description = d; a.isTool = tool; a.level = lvl; });
            return new()
            {
                S("grabber", "Tools", "Grabber Stick", 180, "Pick up trash from 4 m away, twice as fast as hands.", tool: true),
                S("mop", "Tools", "Mop & Bucket", 140, "Scrubs stains about 2.5× faster than the sponge.", tool: true),
                S("vac", "Tools", "Shop-Vac", 550, "Hold LMB to suck up dust piles and small trash in a cone.", tool: true),
                S("washer", "Tools", "Pressure Washer", 1200, "Blasts stains and dust in a wide area from 5 m away.", tool: true),
                S("dolly", "Gear", "Hand Truck Dolly", 220, "Carry bulky junk at full speed. Needed for dead fridges and washers."),
                S("headlamp", "Gear", "Headlamp", 80, "Press F to light up dark rooms and night shifts."),
                S("belt", "Gear", "Tool Belt XL", 350, "Carry 6 tools at once instead of 4."),
                S("radar", "Gear", "Clutter Radar", 300, "Job card shows distance and direction to the nearest leftover mess."),
                S("bag1", "Bags", "Heavy-Duty Bags", 90, "Trash bag holds 28 instead of 15.", lvl: 1),
                S("bag2", "Bags", "Contractor Bags", 320, "Trash bag holds 45. Fewer trips to the van.", lvl: 2),
                S("cargo1", "Van", "Cargo Racks", 450, "Van cargo 100 → 180.", lvl: 1),
                S("cargo2", "Van", "Box Body", 1400, "Van cargo 180 → 320.", lvl: 2),
                S("engine1", "Van", "Engine Tune", 600, "Top speed 17 → 24 m/s.", lvl: 1),
                S("engine2", "Van", "Big Block", 1500, "Top speed 24 → 31 m/s.", lvl: 2),
                S("vanpaint", "Van", "Van Paint", 80, "Respray the van in a new colour."),
                S("tow", "Van", "Tow Home", 50, "Tow the van back to your parking spot."),
            };
        }

        // ---------- p7_ui.js ADS
        static List<AdDef> Ads()
        {
            AdDef A(string id, string n, int p, int days, int power, bool photo, bool site, string d) =>
                Upsert<AdDef>("Ads", id, n, a => { a.price = p; a.days = days; a.power = power; a.needsPhoto = photo; a.usesSite = site; a.description = d; });
            return new()
            {
                A("flyer", "Flyer drop", 120, 2, 6, false, false, "Paper flyers in mailboxes around town. Cheap, small boost."),
                A("social", "Social media ad", 350, 3, 14, true, true, "Sponsored post with one of your photos. Better photos and a better website mean better results."),
                A("billboard", "Downtown billboard", 1200, 5, 26, true, true, "Your photo and business name on the big billboard in town."),
            };
        }

        // ---------- p5_items.js FURN
        static List<FurnitureDef> Furniture()
        {
            FurnitureDef F(string id, string n, int p, int c, float w, float d, string cat, bool sleep = false, bool flat = false, string act = null) =>
                Upsert<FurnitureDef>("Furniture", id, n, a => { a.price = p; a.comfort = c; a.width = w; a.depth = d; a.category = cat; a.canSleep = sleep; a.flat = flat; a.action = act; });
            return new()
            {
                F("mattress", "Floor Mattress", 40, 2, 1, 2, "Bedroom", sleep: true), F("bed", "Double Bed", 380, 16, 1.6f, 2.1f, "Bedroom", sleep: true),
                F("wardrobe", "Wardrobe", 290, 4, 1.2f, .6f, "Bedroom"), F("sofa", "Comfy Sofa", 420, 12, 2.2f, .9f, "Living"),
                F("armchair", "Armchair", 180, 5, 1, .9f, "Living"), F("coffee", "Coffee Table", 90, 3, 1.1f, .6f, "Living"),
                F("tv", "Big TV + Stand", 650, 10, 1.7f, .5f, "Living", act: "tv"), F("rug", "Patterned Rug", 70, 4, 2.4f, 1.6f, "Living", flat: true),
                F("lamp", "Floor Lamp", 65, 4, .4f, .4f, "Living"), F("plant", "Potted Plant", 40, 3, .5f, .5f, "Decor"),
                F("bigplant", "Monstera", 95, 5, .6f, .6f, "Decor"), F("shelf", "Bookshelf", 160, 5, 1, .35f, "Decor"),
                F("desk", "Work Desk", 150, 3, 1.4f, .7f, "Office"), F("pc", "Gaming Setup", 1200, 15, 1.6f, .8f, "Office", act: "tv"),
                F("ochair", "Office Chair", 130, 3, .6f, .6f, "Office"), F("fridge", "Fridge", 500, 6, .8f, .7f, "Kitchen"),
                F("counter", "Kitchen Counter", 300, 5, 1.8f, .62f, "Kitchen"), F("stove", "Stove", 380, 5, .7f, .62f, "Kitchen"),
                F("dtable", "Dining Set", 260, 5, 1.6f, 1.6f, "Kitchen"), F("neon", "Neon Tubes", 250, 8, .6f, .3f, "Decor"),
                F("aquarium", "Aquarium", 700, 12, 1.3f, .5f, "Decor"), F("arcade", "Arcade Cabinet", 900, 12, .7f, .7f, "Fun", act: "tv"),
                F("beanbag", "Bean Bag", 110, 4, .9f, .9f, "Fun"), F("speaker", "Tower Speakers", 280, 6, 1.6f, .4f, "Fun"),
                F("bag", "Punching Bag", 190, 6, .8f, .8f, "Fun"),
            };
        }

        // ---------- p5_items.js WALL_PAINTS / FLOORS / VAN_PAINTS (prices from p7_ui.js actions)
        static List<PaintDef> Paints()
        {
            PaintDef P(PaintKind k, string hex, string n, int price) =>
                Upsert<PaintDef>("Paints", hex, n, a => { a.kind = k; a.color = C(hex); a.price = price; }, $"{k.ToString().ToLower()}_{hex.TrimStart('#')}");
            var list = new List<PaintDef>();
            foreach (var (hex, n) in new[] { ("#e8dfcc", "Rental Beige"), ("#f4f1ea", "Gallery White"), ("#b9d6c4", "Sage"), ("#a9c6e8", "Sky"), ("#f2c6b6", "Peach"), ("#3d4a5c", "Midnight"), ("#f2d48f", "Mustard"), ("#c9b6e4", "Lilac") })
                list.Add(P(PaintKind.Wall, hex, n, hex == Formulas.DefaultWall ? 0 : 60));
            foreach (var (hex, n) in new[] { ("#9b7653", "Oak Laminate"), ("#5e4636", "Walnut"), ("#cfc8b9", "Concrete"), ("#e8e4da", "White Tile"), ("#3a6e6e", "Teal Carpet"), ("#7a2e2e", "Red Carpet") })
                list.Add(P(PaintKind.Floor, hex, n, hex == Formulas.DefaultFloor ? 0 : 150));
            foreach (var (hex, n) in new[] { ("#f4f2ec", "White"), ("#ff8a1f", "Orange"), ("#2f9e6a", "Green"), ("#2e5e9a", "Blue"), ("#c0392b", "Red"), ("#16191d", "Black"), ("#f2c230", "Yellow"), ("#8e44ad", "Purple") })
                list.Add(P(PaintKind.Van, hex, n, hex == "#f4f2ec" ? 0 : 80));
            return list;
        }

        // ---------- p4b_people.js CLOTHES
        static List<ClothingDef> Clothing()
        {
            ClothingDef Cl(string id, ClothingSlot slot, string n, int p) => Upsert<ClothingDef>("Clothing", id, n, a => { a.slot = slot; a.price = p; });
            const ClothingSlot top = ClothingSlot.Top, pants = ClothingSlot.Pants, shoes = ClothingSlot.Shoes, hat = ClothingSlot.Hat, gl = ClothingSlot.Glasses, acc = ClothingSlot.Accessory;
            return new()
            {
                Cl("tee", top, "Basic Tee", 25), Cl("longtee", top, "Long Sleeve", 35), Cl("polo", top, "Polo Shirt", 45), Cl("tank", top, "Tank Top", 20),
                Cl("hoodie", top, "Hoodie", 60), Cl("jacket", top, "Work Jacket", 90), Cl("hazmat", top, "Hazmat Suit", 250),
                Cl("jeans", pants, "Jeans", 40), Cl("joggers", pants, "Joggers", 45), Cl("cargo", pants, "Cargo Pants", 55), Cl("shorts", pants, "Shorts", 30),
                Cl("sneakers", shoes, "Sneakers", 50), Cl("boots", shoes, "Work Boots", 85), Cl("slides", shoes, "Slides", 20),
                Cl("cap", hat, "Baseball Cap", 25), Cl("beanie", hat, "Beanie", 20), Cl("bucket", hat, "Bucket Hat", 30), Cl("hardhat", hat, "Hard Hat", 40),
                Cl("round", gl, "Round Glasses", 60), Cl("square", gl, "Square Frames", 55), Cl("shades", gl, "Sunglasses", 45), Cl("aviator", gl, "Aviators", 90),
                Cl("chain", acc, "Gold Chain", 300), Cl("watch", acc, "Wristwatch", 150), Cl("earrings", acc, "Earrings", 80), Cl("backpack", acc, "Backpack", 70), Cl("mask", acc, "Respirator", 120),
            };
        }

        // ---------- p4b_people.js HAIRSTYLES + BEARDS
        static List<HairstyleDef> Hairstyles()
        {
            HairstyleDef H(string id, string n, int p, bool beard = false) =>
                Upsert<HairstyleDef>("Hairstyles", id, n, a => { a.price = p; a.isBeard = beard; }, (beard ? "beard_" : "hair_") + id);
            return new()
            {
                H("short", "Short Crop", 45), H("buzz", "Buzz Cut", 30), H("sidepart", "Side Part", 60), H("long", "Long", 70), H("pony", "Ponytail", 65),
                H("bun", "Top Bun", 65), H("curly", "Curls", 80), H("mohawk", "Mohawk", 90), H("mullet", "Mullet", 75), H("bald", "Shaved", 25),
                H("none", "Clean shave", 15, true), H("stubble", "Stubble", 20, true), H("goatee", "Goatee", 25, true), H("mustache", "Mustache", 25, true), H("full", "Full Beard", 35, true),
            };
        }

        // ---------- p4d_life.js WX_TYPES
        static List<WeatherDef> Weather()
        {
            WeatherDef X(string id, string n, float cover, float rain, float fog, float wind, int w, bool light = false) =>
                Upsert<WeatherDef>("Weather", id, n, a => { a.cover = cover; a.rain = rain; a.fog = fog; a.wind = wind; a.weight = w; a.lightning = light; });
            return new()
            {
                X("clear", "Sunny", .05f, 0, 0, .25f, 34), X("cloudy", "Partly cloudy", .45f, 0, 0, .45f, 24),
                X("overcast", "Overcast", .85f, 0, .15f, .5f, 12), X("rain", "Rain", .92f, .65f, .3f, .6f, 15),
                X("storm", "Thunderstorm", 1, 1, .4f, 1, 6, light: true), X("fog", "Foggy", .6f, 0, 1, .08f, 9),
            };
        }

        // ---------- helpers

        static T Upsert<T>(string folder, string id, string name, Action<T> fill, string file = null) where T : Def
        {
            string dir = $"{Root}/{folder}";
            EnsureFolder(dir);
            string path = $"{dir}/{file ?? id}.asset";
            if (!Written.Add(path)) throw new InvalidOperationException($"Duplicate data id/file: {path}");
            var a = AssetDatabase.LoadAssetAtPath<T>(path);
            bool isNew = a == null;
            if (isNew) a = ScriptableObject.CreateInstance<T>();
            a.id = id; a.displayName = name;
            fill(a);
            if (isNew) AssetDatabase.CreateAsset(a, path); else EditorUtility.SetDirty(a);
            return a;
        }

        static int RemoveStale()
        {
            var stale = AssetDatabase.FindAssets("t:ScriptableObject", new[] { Root })
                .Select(AssetDatabase.GUIDToAssetPath).Where(p => p != DatabasePath && !Written.Contains(p)).ToList();
            foreach (var p in stale) { Debug.Log($"[Hoarders] Removing stale data asset {p}"); AssetDatabase.DeleteAsset(p); }
            return stale.Count;
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            int i = path.LastIndexOf('/');
            EnsureFolder(path[..i]);
            AssetDatabase.CreateFolder(path[..i], path[(i + 1)..]);
        }

        static Color C(string hex) => ColorUtility.TryParseHtmlString(hex, out var c) ? c : throw new ArgumentException("Bad colour " + hex);
    }
}
