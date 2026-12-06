using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Hoarders.Player
{
    /// <summary>Owns the player's input actions (from the rebindable HoardersControls asset). Other player parts read from here.</summary>
    [DefaultExecutionOrder(-100)]
    public class PlayerControls : MonoBehaviour
    {
        [SerializeField] InputActionAsset asset;

        public InputAction Move { get; private set; }
        public InputAction Look { get; private set; }
        public InputAction Sprint { get; private set; }
        public InputAction Jump { get; private set; }
        public InputAction Use { get; private set; }
        public InputAction Interact { get; private set; }
        public InputAction View { get; private set; }
        public InputAction Pause { get; private set; }
        public InputAction Scroll { get; private set; }
        public InputAction[] Slots { get; private set; }

        /// <summary>True while any menu owns the mouse (pause, later phone/modals). Gameplay input is ignored.</summary>
        public bool Blocked => blockers.Count > 0;

        /// <summary>Each overlay blocks/unblocks for itself, so closing one can't unblock input while another is still open.</summary>
        public void SetBlocked(object owner, bool on)
        {
            if (on) blockers.Add(owner); else blockers.Remove(owner);
        }

        readonly HashSet<object> blockers = new();
        InputActionMap map;

        void Awake()
        {
            map = asset.FindActionMap("Player", true);
            Move = map.FindAction("Move", true);
            Look = map.FindAction("Look", true);
            Sprint = map.FindAction("Sprint", true);
            Jump = map.FindAction("Jump", true);
            Use = map.FindAction("Use", true);
            Interact = map.FindAction("Interact", true);
            View = map.FindAction("View", true);
            Pause = map.FindAction("Pause", true);
            Scroll = map.FindAction("Scroll", true);
            Slots = new InputAction[6];
            for (int i = 0; i < Slots.Length; i++) Slots[i] = map.FindAction("Slot" + (i + 1), true);
        }

        void OnEnable() => map.Enable();
        void OnDisable() => map.Disable();

        /// <summary>Gameplay press this frame (false while a menu is open).</summary>
        public bool Pressed(InputAction a) => !Blocked && a.WasPressedThisFrame();
        public bool Held(InputAction a) => !Blocked && a.IsPressed();

        /// <summary>Key label for prompts, follows rebinding ("E").</summary>
        public static string KeyLabel(InputAction a) => a.GetBindingDisplayString();
    }
}
