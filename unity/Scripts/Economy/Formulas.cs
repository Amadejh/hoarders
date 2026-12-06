using System;
using System.Collections.Generic;
using System.Linq;
using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Economy
{
    /// <summary>Pure economy / popularity / heat formulas. Ported 1:1 from p6_game.js and p7_ui.js (GDD §7, §8, §11).</summary>
    public static class Formulas
    {
        public const string DefaultWall = "#e8dfcc", DefaultFloor = "#9b7653";

        public static readonly IReadOnlyDictionary<string, float> PhotoQuality =
            new Dictionary<string, float> { ["after"] = 1f, ["before"] = .65f, ["progress"] = .45f, ["general"] = .3f };

        /// <summary>JS Math.round (half rounds up), not banker's rounding.</summary>
        public static int JsRound(float x) => (int)Math.Floor(x + .5);

        static readonly int[] BagCaps = { 15, 28, 45 }, CargoCaps = { 100, 180, 320 };
        static readonly float[] MaxSpeeds = { 17f, 24f, 31f };

        // Levels come from the save, so clamp instead of trusting them.
        public static int BagCap(int lvl) => BagCaps[Math.Clamp(lvl, 0, 2)];
        public static int CargoCap(int lvl) => CargoCaps[Math.Clamp(lvl, 0, 2)];
        public static float MaxSpeed(int lvl) => MaxSpeeds[Math.Clamp(lvl, 0, 2)];

        static float Quality(Photo p) => p != null && p.tag != null && PhotoQuality.TryGetValue(p.tag, out var q) ? q : 0;
        public static int HotbarSlots(GameState s) => s.belt ? 6 : 4;

        public static int UnlockedTier(GameState s) =>
            1 + (s.jobsDone >= 2 ? 1 : 0) + (s.jobsDone >= 5 ? 1 : 0) + (s.jobsDone >= 9 ? 1 : 0);

        // ---------- popularity

        public static int SiteScore(GameState s, bool force = false)
        {
            var site = s.site;
            if (site == null || (!site.published && !force)) return 0;
            float sc = 10;
            if (site.name != null && site.name.Trim().Length > 2) sc += 10;
            if (!string.IsNullOrEmpty(site.tagline)) sc += 5;
            sc += Math.Min(15, site.services.Values.Count(on => on) * 5);
            var ph = site.photos.Select(id => s.photos.Find(p => p.id == id)).Where(p => p != null).ToList();
            sc += Math.Min(30f, ph.Sum(p => Quality(p) * 8));
            int pairs = ph.Where(p => p.tag == "before" && p.job != null)
                          .Select(p => p.job).Distinct()
                          .Count(j => ph.Any(q => q.tag == "after" && q.job == j));
            sc += Math.Min(15, pairs * 8);
            sc += Math.Min(15, s.jobsDone * 2);
            return Math.Min(100, JsRound(sc));
        }

        public static int AdBoost(GameState s) => s.ads.Where(a => a.until >= s.day).Sum(a => a.power);

        public static float PopEff(GameState s) => Mathf.Clamp(s.rep + AdBoost(s) + SiteScore(s) * .15f, 0, 100);

        public static float PayMult(GameState s) => .6f + PopEff(s) / 100f * .8f;

        public static int OffersMax(GameState s)
        {
            float p = PopEff(s);
            return p < 20 ? 1 : p < 45 ? 2 : p < 75 ? 3 : 4;
        }

        /// <summary>Power of a campaign bought now. `photo` may be null (no photo picked).</summary>
        public static int AdPower(GameState s, AdDef ad, Photo photo)
        {
            float pw = ad.power;
            if (ad.needsPhoto)
            {
                bool pair = photo?.job != null && s.photos.Any(q => q.job == photo.job && q.id != photo.id && q.tag != photo.tag
                                                                   && (q.tag == "before" || q.tag == "after"));
                pw *= .5f + Quality(photo) * .7f + (pair ? .2f : 0);
            }
            if (ad.usesSite) pw *= .6f + SiteScore(s) / 250f;
            return JsRound(pw);
        }

        // ---------- offers & jobs

        /// <summary>roll = rand(0.92, 1.12).</summary>
        public static int NormalOfferPay(int basePay, int dirt, float payMult, float roll) =>
            JsRound(basePay * (.7f + .3f * dirt) * payMult * roll / 5f) * 5;

        /// <summary>roll = rand(0.9, 1.2).</summary>
        public static int CrimeOfferPay(int basePay, float roll) => JsRound(basePay * 3.2f * roll / 10f) * 10;

        public static float CrimeOfferChance(GameState s) =>
            s.jobsDone < 1 ? 0 : .17f + (s.site != null && s.site.services.TryGetValue("bio", out var bio) && bio ? .15f : 0);

        /// <summary>Normal job payout at `clean` (0..1): pay × clean, +15 % spotless bonus at 100 %.</summary>
        public static (int basePay, int bonus) JobPayout(int offerPay, float clean) =>
            (JsRound(offerPay * clean), clean >= .999f ? JsRound(offerPay * .15f) : 0);

        public static int RepForFinish(float clean) => clean >= .999f ? 5 : clean >= .95f ? 3 : 1;

        // ---------- heat & raids

        public static string HeatLabel(float h) => h < 15 ? "None" : h < 40 ? "Low" : h < 70 ? "High" : "Extreme";

        public static float CrimeFinishHeat(int evidenceLeft, float clean) => 10 + evidenceLeft * 6 + (clean < .97f ? 6 : 0);

        /// <summary>Morning raid chance. Zero below 20 heat.</summary>
        public static float RaidChance(float heat) => heat < 20 ? 0 : Mathf.Pow(heat / 100f, 1.5f) * .42f;

        public static int RaidFine(int money) => Math.Max(400, JsRound(money * .35f));

        // ---------- apartment

        public static int Comfort(GameState s, Func<string, int> comfortOf) =>
            s.furniture.Sum(f => comfortOf(f.id)) + (s.wall != DefaultWall ? 3 : 0) + (s.floor != DefaultFloor ? 3 : 0);

        public static float RestedFor(int comfort) => comfort >= 80 ? 1.25f : comfort >= 45 ? 1.15f : comfort >= 20 ? 1.08f : 1f;
    }
}
