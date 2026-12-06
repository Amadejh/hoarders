using Hoarders.Save;
using UnityEngine;

namespace Hoarders.Core
{
    /// <summary>Lives in the Boot scene. Creates services and loads (or starts) the save.</summary>
    [DefaultExecutionOrder(-1000)]
    [RequireComponent(typeof(GameClock))]
    public class GameBootstrap : MonoBehaviour
    {
        [SerializeField] GameDatabase database;
        [SerializeField] string slot = "slot1";

        void Awake()
        {
            if (Game.Ready) { Destroy(gameObject); return; }
            DontDestroyOnLoad(gameObject);
            if (database == null)
            {
                Debug.LogError("[Hoarders] GameBootstrap has no GameDatabase. Run Hoarders/Data/Rebuild All and assign it.");
                return; // fail here, not with a null Game.Db somewhere later
            }

            var saves = new SaveSystem();
            GameState state;
            try { state = saves.Exists(slot) ? saves.Load(slot) : new GameState(); }
            catch (System.Exception e)
            {
                // Load() moved corrupt files aside or, if it couldn't, locked the slot, so the fresh state can't overwrite them.
                Debug.LogError($"[Hoarders] Could not load save '{slot}', starting fresh{(saves.IsLocked(slot) ? " (slot locked: saving disabled)" : "")}: {e.Message}");
                state = new GameState();
            }
            Game.Init(database, saves, GetComponent<GameClock>(), state, slot);
            Debug.Log($"[Hoarders] Boot ok. Day {state.day} {GameClock.Format(state.time)}, ${state.money}.");
        }
    }
}
