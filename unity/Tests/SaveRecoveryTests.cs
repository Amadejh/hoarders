using System.IO;
using System.Linq;
using Hoarders.Core;
using Hoarders.Save;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Hoarders.Tests
{
    /// <summary>Bad saves are never destroyed; the backup is used when the main file is broken.</summary>
    public class SaveRecoveryTests
    {
        string dir;
        SaveSystem saves;

        [SetUp]
        public void SetUp()
        {
            dir = Path.Combine(Path.GetTempPath(), "HoardersSaveRecovery_" + System.Guid.NewGuid().ToString("N"));
            saves = new SaveSystem(dir);
        }

        [TearDown]
        public void TearDown()
        {
            if (Directory.Exists(dir)) Directory.Delete(dir, true);
            SaveSystem.Migrations.Remove(0);
        }

        string[] Corrupt() => Directory.GetFiles(dir, "*.corrupt-*.json");

        [Test]
        public void Save_LeavesNoTmp_AndKeepsBackupOfPrevious()
        {
            saves.Save(new GameState { money = 1 }, "s");
            saves.Save(new GameState { money = 2 }, "s");
            Assert.IsFalse(File.Exists(saves.PathFor("s") + ".tmp"));
            Assert.AreEqual(1, SaveSystem.FromJson(File.ReadAllText(saves.BackupFor("s"))).money);
            Assert.AreEqual(2, saves.Load("s").money);
        }

        [Test]
        public void CorruptMain_FallsBackToBackup_AndQuarantinesMain()
        {
            saves.Save(new GameState { money = 1 }, "s");
            saves.Save(new GameState { money = 2 }, "s");
            File.WriteAllText(saves.PathFor("s"), "{ \"money\": 9, trunc");

            LogAssert.ignoreFailingMessages = true;
            Assert.AreEqual(1, saves.Load("s").money);
            Assert.AreEqual(1, Corrupt().Length);
            Assert.AreEqual("{ \"money\": 9, trunc", File.ReadAllText(Corrupt()[0]));

            // Saving now must not touch the quarantined file or push the good backup out with garbage.
            saves.Save(new GameState { money = 3 }, "s");
            Assert.AreEqual(1, Corrupt().Length);
            Assert.AreEqual(3, saves.Load("s").money);
        }

        [Test]
        public void NewerVersion_IsLeftInPlace_SlotLocked_BackupNotUsed()
        {
            saves.Save(new GameState { money = 1 }, "s");
            saves.Save(new GameState { money = 2 }, "s");
            string newer = $"{{\"version\": {GameState.CurrentVersion + 1}, \"money\": 77}}";
            File.WriteAllText(saves.PathFor("s"), newer);

            Assert.Throws<InvalidDataException>(() => saves.Load("s"));
            Assert.IsTrue(saves.IsLocked("s"));
            Assert.Throws<System.InvalidOperationException>(() => saves.Save(new GameState(), "s"));
            Assert.AreEqual(newer, File.ReadAllText(saves.PathFor("s")));
            Assert.AreEqual(1, SaveSystem.FromJson(File.ReadAllText(saves.BackupFor("s"))).money);
            Assert.IsEmpty(Corrupt());
        }

        [Test]
        public void CorruptMainThatCantBeMoved_LocksSlot_AndBackupSurvives()
        {
            saves.Save(new GameState { money = 1 }, "s");
            saves.Save(new GameState { money = 2 }, "s");
            File.WriteAllText(saves.PathFor("s"), "garbage");

            LogAssert.ignoreFailingMessages = true;
            // A reader that doesn't share Delete blocks the rename (like antivirus / sync tools), but reading still works.
            using (new FileStream(saves.PathFor("s"), FileMode.Open, FileAccess.Read, FileShare.Read))
                Assert.Throws<InvalidDataException>(() => saves.Load("s"));

            Assert.IsTrue(saves.IsLocked("s"));
            Assert.Throws<System.InvalidOperationException>(() => saves.Save(new GameState(), "s"));
            Assert.AreEqual("garbage", File.ReadAllText(saves.PathFor("s")));
            Assert.AreEqual(1, SaveSystem.FromJson(File.ReadAllText(saves.BackupFor("s"))).money);
        }

        [Test]
        public void LockedMainFile_IsNotTreatedAsCorrupt()
        {
            saves.Save(new GameState { money = 5 }, "s");
            using (new FileStream(saves.PathFor("s"), FileMode.Open, FileAccess.ReadWrite, FileShare.None))
                Assert.Throws<InvalidDataException>(() => saves.Load("s"));
            Assert.IsTrue(saves.IsLocked("s"));
            Assert.IsEmpty(Corrupt());
            Assert.AreEqual(5, new SaveSystem(dir).Load("s").money);
        }

        [Test]
        public void MigrationProblem_LocksSlot_KeepsMain_DoesNotRestoreBackup()
        {
            saves.Save(new GameState { money = 1 }, "s");
            saves.Save(new GameState { money = 2 }, "s");
            File.WriteAllText(saves.PathFor("s"), "{\"version\": 0, \"money\": 50}");
            SaveSystem.Migrations[0] = o => throw new System.InvalidCastException("bug in migration");

            Assert.Throws<InvalidDataException>(() => saves.Load("s"));
            Assert.IsTrue(saves.IsLocked("s"));
            Assert.AreEqual("{\"version\": 0, \"money\": 50}", File.ReadAllText(saves.PathFor("s")));
            Assert.IsEmpty(Corrupt());
        }

        [Test]
        public void MainMissing_NewerBackup_LocksSlot_KeepsBackup()
        {
            Directory.CreateDirectory(dir);
            string newer = $"{{\"version\": {GameState.CurrentVersion + 1}}}";
            File.WriteAllText(saves.BackupFor("s"), newer);

            Assert.Throws<InvalidDataException>(() => saves.Load("s"));
            Assert.IsTrue(saves.IsLocked("s"));
            Assert.AreEqual(newer, File.ReadAllText(saves.BackupFor("s")));
            Assert.IsTrue(saves.Exists("s"));
        }

        [Test]
        public void NullStringListElements_AreDropped()
        {
            var s = SaveSystem.FromJson($"{{\"version\": {GameState.CurrentVersion}, \"ownedTools\": [\"hands\", null], \"wardrobe\": [null]}}");
            CollectionAssert.AreEqual(new[] { "hands" }, s.ownedTools);
            Assert.IsEmpty(s.wardrobe);
        }

        [Test]
        public void NullListElements_AreDropped()
        {
            var s = SaveSystem.FromJson($"{{\"version\": {GameState.CurrentVersion}, \"photos\": [null, {{\"id\": \"a\", \"tag\": \"after\"}}], \"offers\": [null], \"furniture\": [null]}}");
            Assert.AreEqual(1, s.photos.Count);
            Assert.IsEmpty(s.offers);
            Assert.IsEmpty(s.furniture);
        }

        [Test]
        public void BothBroken_Throws_AndKeepsBoth()
        {
            Directory.CreateDirectory(dir);
            File.WriteAllText(saves.PathFor("s"), "garbage");
            File.WriteAllText(saves.BackupFor("s"), "also garbage");

            LogAssert.ignoreFailingMessages = true;
            Assert.Throws<InvalidDataException>(() => saves.Load("s"));
            Assert.AreEqual(2, Corrupt().Length);
        }

        [Test]
        public void NullFields_KeepDefaults()
        {
            var s = SaveSystem.FromJson($"{{\"version\": {GameState.CurrentVersion}, \"ownedTools\": null, \"site\": {{\"services\": null, \"photos\": null}}, \"active\": null}}");
            CollectionAssert.AreEqual(new[] { "hands", "sponge", "broom" }, s.ownedTools);
            Assert.IsNotNull(s.site.services);
            Assert.IsNotNull(s.site.photos);
            Assert.IsNull(s.active);
        }

        [Test]
        public void MissingVersion_IsTreatedAsZero() =>
            Assert.That(() => SaveSystem.FromJson("{\"money\": 5}"), Throws.TypeOf<SaveMigrationException>().With.Message.Contains("version 0"));

        [Test]
        public void MigrationThatDoesNotBumpVersion_Throws()
        {
            SaveSystem.Migrations[0] = o => { o["money"] = 1; };
            Assert.Throws<SaveMigrationException>(() => SaveSystem.FromJson("{\"version\": 0}"));
        }

        [Test]
        public void UnknownPhotoTagAndBadLevels_DontThrow()
        {
            var s = new GameState { jobsDone = 0, site = new Site { published = true } };
            s.photos.Add(new Photo { id = "x", tag = "weird" });
            s.site.photos.Add("x");
            Assert.AreEqual(40, Hoarders.Economy.Formulas.SiteScore(s));
            Assert.AreEqual(45, Hoarders.Economy.Formulas.BagCap(7));
            Assert.AreEqual(15, Hoarders.Economy.Formulas.BagCap(-1));
        }
    }
}
