using System.Linq;
using Hoarders.Core;
using Hoarders.Editor;
using Hoarders.Economy;
using NUnit.Framework;
using UnityEditor;

namespace Hoarders.Tests
{
    /// <summary>The generated assets exist and match the prototype tables.</summary>
    public class DataTests
    {
        GameDatabase db;

        [OneTimeSetUp]
        public void Load()
        {
            db = AssetDatabase.LoadAssetAtPath<GameDatabase>(DataRebuilder.DatabasePath);
            Assert.IsNotNull(db, "Run Hoarders/Data/Rebuild All first.");
        }

        [Test]
        public void Counts()
        {
            Assert.AreEqual(7, db.tools.Count);
            Assert.AreEqual(15, db.trash.FindAll(t => !t.crime).Count);
            Assert.AreEqual(6, db.trash.FindAll(t => t.crime).Count);
            Assert.AreEqual(8, db.bulky.FindAll(b => !b.crime).Count);
            Assert.AreEqual(8, db.valuables.Count);
            Assert.AreEqual(8, db.properties.FindAll(p => !p.isHome).Count);
            Assert.AreEqual(1, db.properties.FindAll(p => p.isHome).Count);
            Assert.AreEqual(3, db.ads.Count);
            Assert.AreEqual(25, db.furniture.Count);
            Assert.AreEqual(27, db.clothing.Count);
            Assert.AreEqual(10, db.hairstyles.FindAll(h => !h.isBeard).Count);
            Assert.AreEqual(5, db.hairstyles.FindAll(h => h.isBeard).Count);
            Assert.AreEqual(6, db.weather.Count);
            Assert.IsFalse(db.tools.Contains(null) || db.properties.Contains(null) || db.furniture.Contains(null));
        }

        [Test]
        public void IdsAreUniquePerList()
        {
            void Unique<T>(System.Collections.Generic.List<T> list) where T : Def
            {
                var dupes = list.GroupBy(d => d.id).Where(g => g.Count() > 1).Select(g => g.Key).ToList();
                Assert.IsEmpty(dupes, typeof(T).Name + " duplicate ids");
            }
            Unique(db.tools); Unique(db.trash); Unique(db.bulky); Unique(db.valuables); Unique(db.properties);
            Unique(db.shopItems); Unique(db.ads); Unique(db.furniture); Unique(db.clothing); Unique(db.weather);
            Unique(db.paints.FindAll(p => p.kind == Apartment.PaintKind.Wall));
            Unique(db.paints.FindAll(p => p.kind == Apartment.PaintKind.Floor));
            Unique(db.paints.FindAll(p => p.kind == Apartment.PaintKind.Van));
            Unique(db.hairstyles.FindAll(h => h.isBeard));
            Unique(db.hairstyles.FindAll(h => !h.isBeard));
        }

        [Test]
        public void SpotChecks()
        {
            var mansion = GameDatabase.Find(db.properties, "mansion");
            Assert.AreEqual(2200, mansion.basePay);
            Assert.AreEqual(4, mansion.tier);
            Assert.AreEqual(19, mansion.furnish.Count);
            Assert.IsTrue(GameDatabase.Find(db.properties, "motel").crimeOnly);
            Assert.AreEqual(5.5f, GameDatabase.Find(db.tools, "washer").reach);
            Assert.IsTrue(GameDatabase.Find(db.bulky, "dead_fridge").needsDolly);
            Assert.AreEqual(1200, GameDatabase.Find(db.shopItems, "washer").price);
            Assert.AreEqual(16, GameDatabase.Find(db.furniture, "bed").comfort);
            Assert.AreEqual(6, GameDatabase.Find(db.weather, "storm").weight);
            Assert.IsTrue(GameDatabase.Find(db.valuables, "cash_envelope").cash);
        }

        [Test]
        public void FurnishReferencesExistingFurniture()
        {
            foreach (var p in db.properties)
            foreach (var f in p.furnish)
                Assert.IsNotNull(GameDatabase.Find(db.furniture, f.furniture), $"{p.id} furnishes unknown '{f.furniture}'");
        }

        [Test]
        public void DefaultApartmentComfort_FromRealData() =>
            Assert.AreEqual(2, Formulas.Comfort(new GameState(), id => GameDatabase.Find(db.furniture, id).comfort));
    }
}
