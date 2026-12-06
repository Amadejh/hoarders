using Hoarders.Tools;
using UnityEngine;

namespace Hoarders.Player
{
    /// <summary>
    /// First-person arms + held tool, drawn by an overlay camera so they never clip into walls.
    /// Procedural motion: idle breathing, walk sway synced to head bob, look lag, lower/raise on tool switch,
    /// and a use animation per <see cref="UseAnim"/> (pick, scrub, sweep, vacuum, spray).
    /// Tool models are children of <see cref="grip"/> (and of the third-person avatar's hand socket) named by tool id.
    /// ponytail: placeholder primitive arms; swap the Arms children for a rigged FPS-arms mesh, keep this driver.
    /// </summary>
    public class Viewmodel : MonoBehaviour
    {
        [SerializeField] PlayerMotor motor;
        [SerializeField] ToolBelt belt;
        [SerializeField] PlayerControls input;
        [Tooltip("Animated root of both arms.")]
        [SerializeField] Transform rig;
        [SerializeField] Transform leftArm;
        [SerializeField] Transform rightArm;
        [Tooltip("Right palm: holds the first-person tool models.")]
        [SerializeField] Transform grip;
        [Tooltip("Third-person avatar hand: holds the same tool models for the shoulder view.")]
        [SerializeField] Transform avatarGrip;

        [Header("Feel")]
        [SerializeField] float lookSway = 0.0009f;
        [SerializeField] float walkSway = 0.012f;
        [SerializeField] float switchTime = 0.32f;

        Vector3 rigBasePos;
        Quaternion rigBaseRot;
        Vector3 rightBasePos;
        Quaternion rightBaseRot;
        Vector2 swayVel, sway;
        float use;          // 0..1 blend of the use animation
        float pickT = 1;    // one-shot pick progress
        float switchT = 1;  // 0..1, lower-swap-raise
        ToolDef shown;

        void Awake()
        {
            rigBasePos = rig.localPosition; rigBaseRot = rig.localRotation;
            rightBasePos = rightArm.localPosition; rightBaseRot = rightArm.localRotation;
        }

        void OnEnable()
        {
            belt.Changed += OnSlot;
            belt.Picked += OnPick;
            motor.ViewChanged += OnView;
        }

        void OnDisable()
        {
            belt.Changed -= OnSlot;
            belt.Picked -= OnPick;
            motor.ViewChanged -= OnView;
        }

        void Start()
        {
            OnView(motor.ThirdPerson);
            if (belt.Current) Show(belt.Current);
        }

        void OnView(bool third) => rig.gameObject.SetActive(!third);
        void OnPick(ToolDef _) => pickT = 0;
        void OnSlot(int _) { if (belt.Current != shown) switchT = shown ? 0 : 1; if (!shown) Show(belt.Current); }

        void Show(ToolDef tool)
        {
            shown = tool;
            SetChildren(grip, tool.id);
            if (avatarGrip) SetChildren(avatarGrip, tool.id);
            // Like the prototype: one hand holds the tool; both hands show only when empty-handed.
            leftArm.gameObject.SetActive(tool.id == "hands");
        }

        static void SetChildren(Transform parent, string id)
        {
            foreach (Transform c in parent) c.gameObject.SetActive(c.name == id);
        }

        void LateUpdate()
        {
            float dt = Time.deltaTime, t = Time.time;
            if (dt <= 0) return;

            // ---- switch: lower the old tool, swap at the bottom, raise the new one
            if (switchT < 1)
            {
                float before = switchT;
                switchT = Mathf.Min(1, switchT + dt / switchTime);
                if (before < 0.5f && switchT >= 0.5f) Show(belt.Current);
            }
            float lower = Mathf.Sin(switchT * Mathf.PI); // 0 → 1 → 0

            // ---- look lag (spring toward the opposite of the mouse motion)
            Vector2 look = input.Blocked ? Vector2.zero : input.Look.ReadValue<Vector2>();
            sway = Vector2.SmoothDamp(sway, -look * lookSway, ref swayVel, 0.08f);
            sway = Vector2.ClampMagnitude(sway, 0.04f);

            // ---- walk + idle
            float move = Mathf.Clamp01(motor.Speed / motor.WalkSpeed) * (motor.Grounded ? 1 : 0.3f);
            float b = motor.Bob;
            Vector3 pos = rigBasePos
                + new Vector3(Mathf.Cos(b * 0.5f) * walkSway * move + sway.x, Mathf.Sin(b) * walkSway * 0.8f * move + sway.y + Mathf.Sin(t * 1.6f) * 0.004f, 0)
                + new Vector3(0, -0.35f * lower, -0.05f * lower);
            Vector3 rot = new Vector3(30f * lower - sway.y * 300f, sway.x * 300f, 0);
            if (motor.Sprinting && !belt.Using) { pos += new Vector3(0.04f, -0.05f, -0.03f); rot += new Vector3(12, -18, 0); }

            // ---- use animation
            use = Mathf.MoveTowards(use, belt.Using && switchT >= 1 ? 1 : 0, dt * 8f);
            Vector3 rPos = Vector3.zero, rRot = Vector3.zero;
            if (shown)
            {
                switch (shown.useAnim)
                {
                    case UseAnim.Pick:
                        if (pickT < 1)
                        {
                            pickT = Mathf.Min(1, pickT + dt / Mathf.Max(0.12f, shown.cooldown));
                            float p = Mathf.Sin(pickT * Mathf.PI);
                            rPos = new Vector3(-0.03f, -0.06f, 0.14f) * p;
                            rRot = new Vector3(25, -10, 0) * p;
                        }
                        break;
                    case UseAnim.Scrub:
                        rPos = new Vector3(Mathf.Cos(t * 14) * 0.045f, Mathf.Sin(t * 14) * 0.03f - 0.04f, 0.08f) * use;
                        rRot = new Vector3(35, 0, Mathf.Sin(t * 14) * 8) * use;
                        break;
                    case UseAnim.Sweep:
                        pos.x += Mathf.Sin(t * 9) * 0.07f * use;
                        rot.y += Mathf.Sin(t * 9) * 18f * use;
                        rot.x += 6 * use;
                        break;
                    case UseAnim.Vacuum:
                        pos += new Vector3(0, -0.02f, 0.05f) * use;
                        pos += Shake(t, 22f, 0.004f) * use;
                        break;
                    case UseAnim.Spray:
                        pos += new Vector3(0, 0, 0.03f) * use + Shake(t, 30f, 0.006f) * use;
                        rot.x += (Mathf.PerlinNoise(t * 30, 3) - 0.5f) * 3f * use;
                        break;
                }
            }

            rig.localPosition = pos;
            rig.localRotation = rigBaseRot * Quaternion.Euler(rot);
            rightArm.localPosition = rightBasePos + rPos;
            rightArm.localRotation = rightBaseRot * Quaternion.Euler(rRot);
        }

        static Vector3 Shake(float t, float freq, float amp) =>
            new Vector3(Mathf.PerlinNoise(t * freq, 0) - 0.5f, Mathf.PerlinNoise(0, t * freq) - 0.5f, 0) * (amp * 2);
    }
}
