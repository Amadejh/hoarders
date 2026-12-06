using System;
using Hoarders.Core;
using Hoarders.Player;
using UnityEngine;

namespace Hoarders.Tools
{
    /// <summary>
    /// The hotbar (state.hotbar, 4 slots or 6 with Tool Belt XL): number keys / mouse wheel select, LMB uses.
    /// Port of prototype selectSlot + wheel handler. Slot 0 is always Hands.
    /// </summary>
    [RequireComponent(typeof(PlayerControls))]
    public class ToolBelt : MonoBehaviour
    {
        public int Slot { get; private set; }
        public int SlotCount => Game.Ready && Game.State.belt ? 6 : 4;
        public ToolDef Current { get; private set; }
        /// <summary>LMB held with a tool out.</summary>
        public bool Using { get; private set; }

        /// <summary>Selected slot changed (index). HUD + viewmodel listen.</summary>
        public event Action<int> Changed;
        /// <summary>A number key for an empty slot was pressed (index). The HUD says so.</summary>
        public event Action<int> EmptySlotPressed;
        /// <summary>A pick tool fired (on press, then every cooldown while held). Phase 2 picks trash on this.</summary>
        public event Action<ToolDef> Picked;

        PlayerControls input;
        float nextPick;

        void Awake() => input = GetComponent<PlayerControls>();

        void Start()
        {
            if (!Game.Ready) { Debug.LogError("[Hoarders] ToolBelt needs the Game services: put a GameBootstrap in the scene."); enabled = false; return; }
            if (!Def(0)) { Debug.LogError("[Hoarders] No 'hands' tool in the GameDatabase: run Hoarders > Data > Rebuild All."); enabled = false; return; }
            Select(0);
        }

        void Update()
        {
            for (int i = 0; i < SlotCount; i++)
                if (input.Pressed(input.Slots[i]))
                {
                    if (Def(i)) Select(i);
                    else EmptySlotPressed?.Invoke(i);
                }

            float wheel = input.Blocked ? 0 : input.Scroll.ReadValue<float>();
            if (wheel != 0) // wheel down = next slot, like the prototype
            {
                int n = NextSlot(Game.State.hotbar, SlotCount, Slot, wheel < 0 ? 1 : -1);
                if (n != Slot) Select(n);
            }

            // A slot can empty under us (tool put back in the van); fall back to hands.
            if (Slot != 0 && !Def(Slot)) Select(0);

            Using = input.Held(input.Use);
            if (Using && Current.kind == ToolKind.Pick && Time.time >= nextPick)
            {
                nextPick = Time.time + Current.cooldown;
                Picked?.Invoke(Current);
            }
        }

        public void Select(int slot)
        {
            Slot = Mathf.Clamp(slot, 0, SlotCount - 1);
            Current = Def(Slot) ?? Def(0);
            Changed?.Invoke(Slot);
        }

        /// <summary>Next filled slot from <paramref name="from"/> in direction <paramref name="dir"/> (±1), wrapping; <paramref name="from"/> if none.</summary>
        public static int NextSlot(string[] hotbar, int count, int from, int dir)
        {
            int n = from;
            for (int i = 0; i < count; i++)
            {
                n = (n + dir + count) % count;
                if (n < hotbar.Length && hotbar[n] != null) return n;
            }
            return from;
        }

        /// <summary>Tool in a hotbar slot, or null if empty / unknown id / services not up.</summary>
        public ToolDef Def(int slot)
        {
            if (!Game.Ready) return null;
            string id = slot < Game.State.hotbar.Length ? Game.State.hotbar[slot] : null;
            return id == null ? null : GameDatabase.Find(Game.Db.tools, id);
        }
    }
}
