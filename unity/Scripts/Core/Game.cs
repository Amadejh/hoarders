using Hoarders.Save;
using UnityEngine;

namespace Hoarders.Core
{
    /// <summary>Thin service locator, wired by GameBootstrap in the Boot scene. The only static mutable state.</summary>
    public static class Game
    {
        public static GameDatabase Db { get; private set; }
        public static SaveSystem Saves { get; private set; }
        public static GameClock Clock { get; private set; }
        public static GameState State { get; private set; }
        public static string Slot { get; private set; }

        public static bool Ready => State != null;

        internal static void Init(GameDatabase db, SaveSystem saves, GameClock clock, GameState state, string slot)
        {
            Db = db; Saves = saves; Clock = clock; State = state; Slot = slot;
        }

        /// <summary>Save the current state to the current slot. False (and logged) if the slot is locked or the write failed.</summary>
        public static bool TrySave()
        {
            if (!Ready) return false;
            if (Saves.IsLocked(Slot)) { Debug.LogWarning($"[Hoarders] Not saving: slot '{Slot}' is locked (its file couldn't be loaded safely)."); return false; }
            try { Saves.Save(State, Slot); return true; }
            catch (System.Exception e) { Debug.LogError($"[Hoarders] Save failed: {e.Message}"); return false; }
        }

        // Survive "Enter Play Mode without domain reload".
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void Reset() { Db = null; Saves = null; Clock = null; State = null; Slot = null; }
    }
}
