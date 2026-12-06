using System.IO;
using Hoarders.Core;
using Hoarders.Save;
using NUnit.Framework;

namespace Hoarders.Tests
{
    public class SaveTests
    {
        string dir;

        [SetUp] public void SetUp() => dir = Path.Combine(Path.GetTempPath(), "HoardersSaveTests_" + System.Guid.NewGuid().ToString("N"));
        [TearDown] public void TearDown() { if (Directory.Exists(dir)) Directory.Delete(dir, true); SaveSystem.Migrations.Remove(0); }

        [Test]
        public void RoundTrip_KeepsValues_AndDoesNotDuplicateDefaults()
        {
            var saves = new SaveSystem(dir);
            var s = new GameState { money = 999, day = 4 };
            s.ownedTools.Add("mop");
            s.active = new Offer { id = "a", prop = "maple", pay = 250 };
            saves.Save(s, "slot1");
            saves.Save(s, "slot1"); // second save goes through the atomic replace path

            var l = saves.Load("slot1");
            Assert.AreEqual(999, l.money);
            Assert.AreEqual(4, l.day);
            CollectionAssert.AreEqual(new[] { "hands", "sponge", "broom", "mop" }, l.ownedTools);
            Assert.AreEqual(1, l.furniture.Count);
            Assert.AreEqual(1, l.wardrobe.FindAll(w => w == "tee").Count);
            Assert.AreEqual(6, l.hotbar.Length);
            Assert.IsNull(l.hotbar[3]);
            Assert.AreEqual("maple", l.active.prop);
        }

        [Test]
        public void NewerVersion_Throws() =>
            Assert.Throws<SaveTooNewException>(() => SaveSystem.FromJson($"{{\"version\": {GameState.CurrentVersion + 1}}}"));

        [Test]
        public void OldVersion_RunsMigration()
        {
            SaveSystem.Migrations[0] = o => { o["money"] = 42; o["version"] = 1; };
            Assert.AreEqual(42, SaveSystem.FromJson("{\"version\": 0}").money);
        }

        [TestCase("[\"hands\", \"mop\"]")]
        [TestCase("null")]
        [TestCase("[null, \"a\", \"b\", \"c\", \"d\", \"e\", \"f\", \"g\"]")]
        public void Hotbar_IsNormalisedToSixSlotsWithHands(string hotbar)
        {
            var s = SaveSystem.FromJson($"{{\"version\": {GameState.CurrentVersion}, \"hotbar\": {hotbar}}}");
            Assert.AreEqual(6, s.hotbar.Length);
            Assert.AreEqual("hands", s.hotbar[0]);
        }

        [Test]
        public void MissingMigration_Throws() =>
            Assert.Throws<SaveMigrationException>(() => SaveSystem.FromJson("{\"version\": 0}"));
    }
}
