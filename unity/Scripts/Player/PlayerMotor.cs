using System;
using Hoarders.Core;
using Unity.Cinemachine;
using UnityEngine;

namespace Hoarders.Player
{
    /// <summary>
    /// CharacterController walk/sprint/jump, mouse look, head bob, footsteps and the first/third-person switch.
    /// Port of prototype p6_game.js updatePlayer + setView. Everything runs in Update; Cinemachine reads the
    /// camera target in LateUpdate, so the view never lags a frame behind the body (no jitter at any fps).
    /// </summary>
    [RequireComponent(typeof(CharacterController), typeof(PlayerControls))]
    public class PlayerMotor : MonoBehaviour
    {
        [Header("Movement (prototype values)")]
        [SerializeField] float walkSpeed = 4.2f;
        [SerializeField] float sprintSpeed = 6.5f;
        [SerializeField] float jumpSpeed = 5.2f;
        [SerializeField] float gravity = 16f;
        [Tooltip("How fast velocity reaches the target speed on the ground (1/s).")]
        [SerializeField] float groundAccel = 14f;
        [SerializeField] float airAccel = 3f;

        [Header("Look")]
        [Tooltip("Degrees per mouse count at sensitivity 1.")]
        [SerializeField] float lookScale = 0.12f;
        [SerializeField] float maxPitch = 83f;

        [Header("View")]
        [SerializeField] Transform cameraTarget;
        [SerializeField] float eyeHeight = 1.62f;
        [SerializeField] float tpPivotHeight = 1.55f;
        [SerializeField] float bobAmount = 0.04f;
        [SerializeField] CinemachineCamera fpCamera;
        [SerializeField] CinemachineCamera tpCamera;
        [Tooltip("Placeholder body shown in third person; casts shadows only in first person.")]
        [SerializeField] Transform avatar;

        [Header("Footsteps")]
        [SerializeField] AudioSource footstepSource;
        [SerializeField] AudioClip[] footstepClips;

        public float Yaw { get; private set; }
        public float Pitch { get; private set; }
        public float Speed { get; private set; }
        public bool Grounded => cc.isGrounded;
        public bool Sprinting { get; private set; }
        /// <summary>Head-bob phase (radians). The viewmodel syncs its walk sway to it.</summary>
        public float Bob { get; private set; }
        public bool ThirdPerson { get; private set; }
        public float WalkSpeed => walkSpeed;
        /// <summary>Eye / shoulder-pivot point in world space: interaction reach is measured from here in both views.</summary>
        public Vector3 Eye => transform.position + Vector3.up * tpPivotHeight;
        /// <summary>View set (also on start). Viewmodel and avatar follow it.</summary>
        public event Action<bool> ViewChanged;
        /// <summary>The player switched view (V or the pause menu); the HUD announces it.</summary>
        public event Action<bool> ViewToggled;

        CharacterController cc;
        PlayerControls input;
        Tools.ToolBelt belt;
        Renderer[] avatarRenderers;
        Vector3 velocity;
        float avatarYaw;

        void Awake()
        {
            cc = GetComponent<CharacterController>();
            input = GetComponent<PlayerControls>();
            belt = GetComponent<Tools.ToolBelt>();
            avatarRenderers = avatar ? avatar.GetComponentsInChildren<Renderer>(true) : Array.Empty<Renderer>();
            Yaw = avatarYaw = transform.eulerAngles.y;
            transform.rotation = Quaternion.identity; // the root never turns; the camera target and avatar do
            if (footstepClips == null || footstepClips.Length == 0) footstepClips = new[] { MakeFootstepClip() };
        }

        void Start() => SetView(Game.Ready && Game.State.settings.view == "tp");

        void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0) return;

            // ---- look (mouse delta is already per-frame, so no dt)
            if (!input.Blocked)
            {
                float sens = lookScale * (Game.Ready ? Game.State.settings.sens : 1f);
                Vector2 d = input.Look.ReadValue<Vector2>() * sens;
                Yaw = Mathf.Repeat(Yaw + d.x, 360f);
                Pitch = Mathf.Clamp(Pitch - d.y, -maxPitch, maxPitch);
            }

            // ---- move
            Vector2 m = input.Blocked ? Vector2.zero : Vector2.ClampMagnitude(input.Move.ReadValue<Vector2>(), 1f);
            Sprinting = input.Held(input.Sprint) && m.sqrMagnitude > 0.01f; // any direction, like the prototype
            float rested = Game.Ready ? Game.State.rested : 1f;
            float target = (Sprinting ? sprintSpeed : walkSpeed) * rested;
            Quaternion yawRot = Quaternion.Euler(0, Yaw, 0);
            Vector3 wish = yawRot * new Vector3(m.x, 0, m.y) * target;

            bool grounded = cc.isGrounded; // from last frame's Move
            float k = 1f - Mathf.Exp(-(grounded ? groundAccel : airAccel) * dt);
            velocity.x = Mathf.Lerp(velocity.x, wish.x, k);
            velocity.z = Mathf.Lerp(velocity.z, wish.z, k);

            if (grounded)
            {
                velocity.y = -2f; // keeps the controller glued to slopes and stairs
                if (input.Pressed(input.Jump)) velocity.y = jumpSpeed;
            }
            else velocity.y -= gravity * dt;

            Vector3 before = transform.position;
            cc.Move(velocity * dt);
            Vector3 moved = transform.position - before;
            if ((cc.collisionFlags & CollisionFlags.Above) != 0 && velocity.y > 0) velocity.y = 0;
            grounded = cc.isGrounded; // after this frame's Move, for bob and footsteps
            Speed = new Vector2(moved.x, moved.z).magnitude / dt;

            // ---- head bob + footsteps (one step per half bob cycle, like the prototype's sin(bob))
            if (grounded && Speed > 0.3f)
            {
                float prev = Bob;
                Bob += dt * Speed * 2.1f;
                if (Mathf.Floor(prev / Mathf.PI) != Mathf.Floor(Bob / Mathf.PI)) Footstep();
            }
            else Bob = Mathf.MoveTowards(Bob, Mathf.Round(Bob / Mathf.PI) * Mathf.PI, dt * 4f); // settle, don't freeze mid-bob

            // ---- camera target: yaw + pitch, eye height + bob in first person, shoulder pivot in third
            float h = ThirdPerson ? tpPivotHeight : eyeHeight + Mathf.Sin(Bob) * bobAmount;
            cameraTarget.localPosition = new Vector3(0, h, 0);
            cameraTarget.rotation = Quaternion.Euler(Pitch, Yaw, 0);

            // ---- avatar faces where it walks, or where you aim while using a tool (prototype avYaw)
            if (avatar)
            {
                bool aiming = belt && belt.Using;
                float want = aiming ? Yaw : Speed > 0.2f ? Mathf.Atan2(moved.x, moved.z) * Mathf.Rad2Deg : avatarYaw;
                avatarYaw = Mathf.LerpAngle(avatarYaw, want, 1f - Mathf.Exp(-dt * 10f));
                avatar.rotation = Quaternion.Euler(0, avatarYaw, 0);
            }

            if (input.Pressed(input.View)) SetView(!ThirdPerson, byPlayer: true);
        }

        public void SetView(bool third, bool byPlayer = false)
        {
            ThirdPerson = third;
            if (Game.Ready) Game.State.settings.view = third ? "tp" : "fp";
            if (fpCamera) fpCamera.enabled = !third;
            if (tpCamera) tpCamera.enabled = third;
            foreach (var r in avatarRenderers)
                r.shadowCastingMode = third ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.ShadowsOnly;
            ViewChanged?.Invoke(third);
            if (byPlayer) ViewToggled?.Invoke(third);
        }

        /// <summary>Teleport without the controller fighting it (spawn points, waking up, leaving the van).</summary>
        public void Warp(Vector3 position, float yaw)
        {
            cc.enabled = false;
            transform.position = position;
            cc.enabled = true;
            Physics.SyncTransforms();
            Yaw = avatarYaw = Mathf.Repeat(yaw, 360f);
            Pitch = 0;
            velocity = Vector3.zero;
        }

        void Footstep()
        {
            if (!footstepSource) return;
            footstepSource.pitch = UnityEngine.Random.Range(0.85f, 1.15f);
            footstepSource.PlayOneShot(footstepClips[UnityEngine.Random.Range(0, footstepClips.Length)], Sprinting ? 0.55f : 0.35f);
        }

        // ponytail: synthesised thud until real footstep samples (per surface) arrive with the town art in Phase 5.
        static AudioClip MakeFootstepClip()
        {
            const int rate = 44100;
            int n = rate * 9 / 100;
            var data = new float[n];
            var rng = new System.Random(7);
            float lp = 0;
            for (int i = 0; i < n; i++)
            {
                float t = (float)i / rate;
                float noise = (float)rng.NextDouble() * 2f - 1f;
                lp += (noise - lp) * 0.18f; // soft low-pass: a scuff, not a hiss
                float thump = Mathf.Sin(2 * Mathf.PI * 85f * t) * 0.6f;
                data[i] = (lp * 0.9f + thump) * Mathf.Exp(-t * 45f);
            }
            var clip = AudioClip.Create("footstep", n, 1, rate, false);
            clip.SetData(data, 0);
            return clip;
        }
    }
}
