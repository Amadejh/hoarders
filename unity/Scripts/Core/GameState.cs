using System;
using System.Collections.Generic;

namespace Hoarders.Core
{
    /// <summary>The whole save. Mirrors newState() in reference/browser-build/p3_world.js.</summary>
    [Serializable]
    public class GameState
    {
        public const int CurrentVersion = 1;
        public const int LogMax = 25;

        public int version = CurrentVersion;

        // Economy / progression
        public int money = 150;
        public float rep = 50;
        public float heat;
        public int crimesDone, reports, jobsDone;
        public int totalEarned;
        public float cleanSum;
        public int raidDay = -1;

        // Time (minutes since midnight of `day`; can run past 1440 until the 02:00 pass-out)
        public int day = 1;
        public float time = 7 * 60;
        public float rested = 1;
        public int tip;

        // Tools & gear
        public List<string> ownedTools = new() { "hands", "sponge", "broom" };
        public string[] hotbar = { "hands", "sponge", "broom", null, null, null };
        public int bagLvl, cargoLvl, engineLvl;
        public bool dolly, headlamp, belt, radar;
        public int bag, cargo;

        // Van
        public string vanColor = "#f4f2ec";
        public List<string> paints = new() { "#f4f2ec" };

        // Apartment
        public List<PlacedFurniture> furniture = new() { new PlacedFurniture { id = "mattress", x = -5.6f, z = 3.2f, r = 0 } };
        public List<string> furnStore = new();
        public string wall = "#e8dfcc", floor = "#9b7653";
        public List<string> walls = new() { "#e8dfcc" };
        public List<string> floors = new() { "#9b7653" };

        // Character
        public bool created;
        public Look look;
        public List<string> wardrobe = new() { "tee", "jeans", "sneakers" };

        // Business
        public List<Photo> photos = new();
        public Site site;
        public List<ActiveAd> ads = new();

        // Jobs
        public List<Offer> offers = new();
        public Offer active;
        public List<Find> finds = new();

        // World
        public WeatherState wx;
        public TransformSave player, van;

        public List<LogEntry> log = new();
        public Settings settings = new();

        public void AddMoney(int amount, string label)
        {
            money += amount;
            if (amount > 0) totalEarned += amount;
            log.Insert(0, new LogEntry { d = day, t = label, a = amount });
            if (log.Count > LogMax) log.RemoveRange(LogMax, log.Count - LogMax);
        }
    }

    [Serializable] public class PlacedFurniture { public string id; public float x, z; public int r; }
    [Serializable] public class LogEntry { public int d; public string t; public int a; }
    [Serializable] public class Find { public string name; public int value; }
    [Serializable] public class TransformSave { public float x, y, z, yaw; }

    [Serializable]
    public class Offer
    {
        public string id, prop, client, msg, col;
        public bool crime;
        public int dirt, pay;
    }

    [Serializable]
    public class Photo
    {
        public string id, tag, job, file; // tag: before / after / progress / general
        public int day;
    }

    [Serializable]
    public class Site
    {
        public string name = "Hoarders Cleaning Co.", tagline = "No mess too big.", theme = "#ff8a1f", layout = "clean";
        public Dictionary<string, bool> services = new() { ["junk"] = true, ["deep"] = true, ["hoard"] = true, ["odd"] = false, ["bio"] = false };
        public List<string> photos = new();
        public bool published;
    }

    [Serializable] public class ActiveAd { public string id, photo; public int power, until; }

    [Serializable]
    public class WeatherState
    {
        public string type = "clear";
        public List<WeatherStep> q = new();
    }

    [Serializable] public class WeatherStep { public string type; public float at; } // at = absolute minutes

    [Serializable]
    public class Look
    {
        public string body = "m";
        public float height = 1;
        public string skin = "#d9a47e", eyes = "#4a3020", hair = "short", hairC = "#3b2414", beard = "none";
        public string top = "tee", topC = "#2f6f45", pants = "jeans", pantsC = "#2e5e9a", shoes = "sneakers", shoesC = "#ecf0f1";
        public string hat, hatC = "#16191d", glasses;
        public List<string> acc = new();
    }

    [Serializable]
    public class Settings
    {
        public float sens = 1, vol = 0.7f, daySpeed = 1;
        public string view = "fp";
    }
}
