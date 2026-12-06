using Hoarders.Tools;
using NUnit.Framework;

namespace Hoarders.Tests
{
    public class ToolBeltTests
    {
        static readonly string[] Bar = { "hands", "sponge", null, "broom", "mop", null };

        [TestCase(0, 1, 4, ExpectedResult = 1)]   // next
        [TestCase(1, 1, 4, ExpectedResult = 3)]   // skips the empty slot
        [TestCase(3, 1, 4, ExpectedResult = 0)]   // wraps, slot 4 is outside a 4-slot belt
        [TestCase(3, 1, 6, ExpectedResult = 4)]   // Tool Belt XL reaches slot 4
        [TestCase(4, 1, 6, ExpectedResult = 0)]   // skips empty slot 5 and wraps
        [TestCase(0, -1, 4, ExpectedResult = 3)]  // backwards wraps
        [TestCase(3, -1, 4, ExpectedResult = 1)]  // backwards skips the empty slot
        public int NextSlot_SkipsEmptyAndWraps(int from, int dir, int count) => ToolBelt.NextSlot(Bar, count, from, dir);

        [Test]
        public void NextSlot_OnlyHands_StaysPut() =>
            Assert.AreEqual(0, ToolBelt.NextSlot(new[] { "hands", null, null, null, null, null }, 4, 0, 1));
    }
}
