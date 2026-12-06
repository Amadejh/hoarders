using System.Collections.Generic;
using Hoarders.Core;
using Hoarders.Economy;
using NUnit.Framework;
using UnityEngine;

namespace Hoarders.Tests
{
    /// <summary>Expected numbers hand-computed from the prototype formulas (p6_game.js / p7_ui.js).</summary>
    public class FormulaTests
    {
        static GameState Fresh() => new();

        static GameState WithSite(bool published, int jobsDone)
        {
            var s = Fresh();
            s.jobsDone = jobsDone;
            s.site = new Site { published = published };
            s.photos = new List<Photo>
            {
                new() { id = "p1", tag = "before", job = "maple" },
                new() { id = "p2", tag = "after", job = "maple" },
                new() { id = "p3", tag = "general" },
            };
            s.site.photos = new List<string> { "p1", "p2", "p3", "missing" };
            return s;
        }

        static AdDef Ad(int power, bool photo, bool site)
        {
            var a = ScriptableObject.CreateInstance<AdDef>();
            a.power = power; a.needsPhoto = photo; a.usesSite = site;
            return a;
        }

        [TestCase(50, 1.0f)]
        [TestCase(0, 0.6f)]
        [TestCase(100, 1.4f)]
        public void PayMult_FromRep(float rep, float expected)
        {
            var s = Fresh(); s.rep = rep;
            Assert.AreEqual(expected, Formulas.PayMult(s), 1e-5);
        }

        [Test]
        public void PayMult_CountsOnlyActiveAds()
        {
            var s = Fresh(); s.day = 5;
            s.ads.Add(new ActiveAd { power = 10, until = 5 });
            s.ads.Add(new ActiveAd { power = 99, until = 4 });
            Assert.AreEqual(1.08f, Formulas.PayMult(s), 1e-5);
        }

        [Test]
        public void PopEff_IsClamped()
        {
            var s = Fresh(); s.rep = 95; s.ads.Add(new ActiveAd { power = 26, until = 99 });
            Assert.AreEqual(100f, Formulas.PopEff(s));
        }

        [TestCase(0, 1)] [TestCase(19.9f, 1)] [TestCase(20, 2)] [TestCase(44.9f, 2)]
        [TestCase(45, 3)] [TestCase(74.9f, 3)] [TestCase(75, 4)] [TestCase(100, 4)]
        public void OffersMax_Thresholds(float rep, int expected)
        {
            var s = Fresh(); s.rep = rep;
            Assert.AreEqual(expected, Formulas.OffersMax(s));
        }

        [Test]
        public void SiteScore_ZeroWhenUnpublished_UnlessForced()
        {
            var s = WithSite(false, 3);
            Assert.AreEqual(0, Formulas.SiteScore(s));
            Assert.AreEqual(70, Formulas.SiteScore(s, force: true)); // 10+10+5+15 + 15.6 photos + 8 pair + 6 jobs = 69.6
        }

        [Test]
        public void SiteScore_NoSite_IsZero() => Assert.AreEqual(0, Formulas.SiteScore(Fresh(), true));

        [Test]
        public void SiteScore_JobsCapAt15()
        {
            Assert.AreEqual(79, Formulas.SiteScore(WithSite(true, 20))); // 40 + 15.6 + 8 + 15 = 78.6
        }

        [Test]
        public void SiteScore_FeedsPopEff()
        {
            var s = WithSite(true, 3);
            Assert.AreEqual(50 + 70 * .15f, Formulas.PopEff(s), 1e-4);
        }

        [Test]
        public void AdPower_PlainFlyer() => Assert.AreEqual(6, Formulas.AdPower(Fresh(), Ad(6, false, false), null));

        [Test]
        public void AdPower_AfterPhotoWithPair_AndSite()
        {
            var s = WithSite(true, 3);
            // 14 × (0.5 + 1×0.7 + 0.2) × (0.6 + 70/250) = 19.6 × 0.88 = 17.25
            Assert.AreEqual(17, Formulas.AdPower(s, Ad(14, true, true), s.photos[1]));
        }

        [Test]
        public void AdPower_NoPhoto_NoSite()
        {
            // 14 × 0.5 × 0.6 = 4.2
            Assert.AreEqual(4, Formulas.AdPower(Fresh(), Ad(14, true, true), null));
        }

        [Test]
        public void AdPower_GeneralPhoto_NoPair()
        {
            var s = WithSite(false, 0);
            // 26 × (0.5 + 0.3×0.7) × 0.6 = 26 × 0.71 × 0.6 = 11.08
            Assert.AreEqual(11, Formulas.AdPower(s, Ad(26, true, true), s.photos[2]));
        }

        [TestCase(0, 0f)]
        [TestCase(19.9f, 0f)]
        [TestCase(20, 0.0375659f)]
        [TestCase(50, 0.1484924f)]
        [TestCase(100, 0.42f)]
        public void RaidChance(float heat, float expected) => Assert.AreEqual(expected, Formulas.RaidChance(heat), 1e-5);

        [TestCase(1000, 400)] [TestCase(2000, 700)] [TestCase(-500, 400)]
        public void RaidFine(int money, int expected) => Assert.AreEqual(expected, Formulas.RaidFine(money));

        [TestCase(0, "None")] [TestCase(14.9f, "None")] [TestCase(15, "Low")] [TestCase(40, "High")] [TestCase(70, "Extreme")]
        public void HeatLabel(float h, string expected) => Assert.AreEqual(expected, Formulas.HeatLabel(h));

        [Test]
        public void Comfort_DefaultApartment() => Assert.AreEqual(2, Formulas.Comfort(Fresh(), id => id == "mattress" ? 2 : 0));

        [Test]
        public void Comfort_CustomWallAndFloorAddThreeEach()
        {
            var s = Fresh(); s.wall = "#b9d6c4"; s.floor = "#5e4636";
            s.furniture.Add(new PlacedFurniture { id = "bed" });
            Assert.AreEqual(2 + 16 + 3 + 3, Formulas.Comfort(s, id => id == "mattress" ? 2 : id == "bed" ? 16 : 0));
        }

        [TestCase(0, 1f)] [TestCase(19, 1f)] [TestCase(20, 1.08f)] [TestCase(45, 1.15f)] [TestCase(80, 1.25f)]
        public void RestedFor(int comfort, float expected) => Assert.AreEqual(expected, Formulas.RestedFor(comfort), 1e-6);

        [TestCase(0, 1)] [TestCase(2, 2)] [TestCase(5, 3)] [TestCase(9, 4)]
        public void UnlockedTier(int jobs, int expected)
        {
            var s = Fresh(); s.jobsDone = jobs;
            Assert.AreEqual(expected, Formulas.UnlockedTier(s));
        }

        [Test]
        public void OfferPay_Normal_And_Crime()
        {
            Assert.AreEqual(275, Formulas.NormalOfferPay(210, 2, 1f, 1f));  // 273 → nearest 5
            Assert.AreEqual(1660, Formulas.CrimeOfferPay(520, 1f));         // 1664 → nearest 10
        }

        [Test]
        public void CrimeOfferChance()
        {
            var s = Fresh();
            Assert.AreEqual(0f, Formulas.CrimeOfferChance(s));
            s.jobsDone = 1;
            Assert.AreEqual(.17f, Formulas.CrimeOfferChance(s), 1e-6);
            s.site = new Site(); s.site.services["bio"] = true;
            Assert.AreEqual(.32f, Formulas.CrimeOfferChance(s), 1e-6);
        }

        [Test]
        public void JobPayout_SpotlessBonus()
        {
            Assert.AreEqual((400, 60), Formulas.JobPayout(400, 1f));
            Assert.AreEqual((360, 0), Formulas.JobPayout(400, .9f));
        }

        [Test]
        public void FinishRepAndCrimeHeat()
        {
            Assert.AreEqual(5, Formulas.RepForFinish(1f));
            Assert.AreEqual(3, Formulas.RepForFinish(.96f));
            Assert.AreEqual(1, Formulas.RepForFinish(.9f));
            Assert.AreEqual(28f, Formulas.CrimeFinishHeat(2, .95f));
            Assert.AreEqual(10f, Formulas.CrimeFinishHeat(0, 1f));
        }

        [Test]
        public void Capacities()
        {
            Assert.AreEqual(new[] { 15, 28, 45 }, new[] { Formulas.BagCap(0), Formulas.BagCap(1), Formulas.BagCap(2) });
            Assert.AreEqual(new[] { 100, 180, 320 }, new[] { Formulas.CargoCap(0), Formulas.CargoCap(1), Formulas.CargoCap(2) });
        }

        [Test]
        public void AddMoney_LogsAndCapsAt25()
        {
            var s = Fresh();
            for (int i = 0; i < 30; i++) s.AddMoney(10, "x");
            s.AddMoney(-50, "spent");
            Assert.AreEqual(150 + 300 - 50, s.money);
            Assert.AreEqual(300, s.totalEarned);
            Assert.AreEqual(25, s.log.Count);
            Assert.AreEqual(-50, s.log[0].a);
        }
    }
}
