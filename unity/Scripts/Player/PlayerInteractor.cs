using System;
using UnityEngine;

namespace Hoarders.Player
{
    public enum ToastKind { Info, Good, Bad, Gold }

    /// <summary>
    /// Centre-screen raycast (prototype castRay): finds the aimed Interactable, exposes it to the HUD and fires it on E.
    /// Tools (Phase 2) reuse <see cref="Aim"/> for what they hit.
    /// </summary>
    [RequireComponent(typeof(PlayerControls), typeof(PlayerMotor))]
    public class PlayerInteractor : MonoBehaviour
    {
        [SerializeField] Camera view;
        [Tooltip("Everything the aim ray can hit. Exclude the Player and Viewmodel layers.")]
        [SerializeField] LayerMask aimMask = ~0;

        /// <summary>What's under the crosshair (any solid collider, or a trigger that is interactable), measured from the eye.</summary>
        public struct AimHit { public bool hit; public RaycastHit info; public float eyeDistance; }

        public AimHit Aim { get; private set; }
        public Interactable Current { get; private set; }
        public Vector3 Eye => motor.Eye;
        public PlayerControls Controls => input;
        public event Action<Interactable> CurrentChanged;
        /// <summary>Short HUD message. A non-null channel replaces the previous toast on that channel (e.g. one per speaker).</summary>
        public event Action<string, ToastKind, string> Toasted;

        public void Toast(string text, ToastKind kind = ToastKind.Info, string channel = null) => Toasted?.Invoke(text, kind, channel);

        PlayerControls input;
        PlayerMotor motor;
        // ponytail: 32 unsorted hits is plenty for a 7-13 m ray indoors; RaycastAll if dense clutter ever overflows it.
        readonly RaycastHit[] hits = new RaycastHit[32];

        void Awake()
        {
            input = GetComponent<PlayerControls>();
            motor = GetComponent<PlayerMotor>();
            if (!view) view = Camera.main;
            if (!view) { Debug.LogError("[Hoarders] PlayerInteractor has no camera."); enabled = false; }
        }

        void Update()
        {
            if (input.Blocked) { Aim = default; SetCurrent(null); return; } // no prompt behind menus
            Aim = Cast();
            var ia = Aim.hit ? Aim.info.collider.GetComponentInParent<Interactable>() : null;
            if (ia && (Aim.eyeDistance > ia.Reach || string.IsNullOrEmpty(ia.Prompt))) ia = null;
            SetCurrent(ia);
            if (Current && input.Pressed(input.Interact)) Current.Interact(this);
        }

        void SetCurrent(Interactable ia)
        {
            if (ia == Current) return;
            Current = ia;
            CurrentChanged?.Invoke(ia);
        }

        AimHit Cast()
        {
            Transform cam = view.transform;
            Vector3 fwd = cam.forward, eye = Eye;
            bool tp = motor.ThirdPerson;
            int n = Physics.RaycastNonAlloc(cam.position, fwd, hits, tp ? 13f : 7f, aimMask, QueryTriggerInteraction.Collide);
            AimHit best = default;
            float bestDist = float.MaxValue;
            for (int i = 0; i < n; i++)
            {
                var h = hits[i];
                // Triggers only count if they are something to interact with (shop zones etc.), never as blockers.
                if (h.collider.isTrigger && !h.collider.GetComponentInParent<Interactable>()) continue;
                // Third person: ignore things between the shoulder camera and the player.
                if (tp && Vector3.Dot(h.point - eye, fwd) < 0.1f) continue;
                if (h.distance < bestDist) { bestDist = h.distance; best = new AimHit { hit = true, info = h, eyeDistance = Vector3.Distance(h.point, eye) }; }
            }
            return best;
        }
    }
}
