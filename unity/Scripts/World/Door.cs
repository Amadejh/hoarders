using Hoarders.Player;
using UnityEngine;

namespace Hoarders.World
{
    /// <summary>
    /// Hinged door: E opens/closes, swinging away from the player. Put this on the hinge pivot with the panel along
    /// local +X (width <see cref="width"/>) and local Z as the panel's normal; the mesh + collider are children.
    /// </summary>
    public class Door : Interactable
    {
        [SerializeField] float openAngle = 100f;
        [SerializeField] float speed = 6f;
        [SerializeField] float width = 1f;
        [SerializeField] bool open;

        Quaternion closedRot, target;
        float targetYaw; // signed open angle used last time (+ swings toward -Z)
        bool moving;

        public override string Prompt => open ? "Close door" : "Open door";

        void Awake()
        {
            closedRot = transform.localRotation;
            targetYaw = openAngle;
            if (open) transform.localRotation = closedRot * Quaternion.Euler(0, targetYaw, 0); // placed open
            target = transform.localRotation;
        }

        public override void Interact(PlayerInteractor player)
        {
            float toYaw;
            if (!open)
            {
                // Swing away from the player: player on the +Z side → yaw positive (panel moves toward -Z).
                Vector3 l = ClosedSpace(player.transform.position);
                toYaw = (l.z > 0 ? 1 : -1) * openAngle;
            }
            else toYaw = 0;

            float fromYaw = open ? targetYaw : 0;
            if (PlayerInSwing(player.transform.position, fromYaw, toYaw))
            {
                player.Toast("Step out of the way of the door first.", ToastKind.Bad);
                return;
            }
            open = !open;
            if (open) targetYaw = toYaw;
            target = closedRot * Quaternion.Euler(0, open ? targetYaw : 0, 0);
            moving = true;
        }

        void Update()
        {
            if (!moving) return;
            transform.localRotation = Quaternion.Slerp(transform.localRotation, target, 1f - Mathf.Exp(-speed * Time.deltaTime));
            if (Quaternion.Angle(transform.localRotation, target) < 0.2f) { transform.localRotation = target; moving = false; }
        }

        /// <summary>World point in the hinge's closed frame (panel along +X, normal Z), ignoring height.</summary>
        Vector3 ClosedSpace(Vector3 world)
        {
            Quaternion closedWorld = (transform.parent ? transform.parent.rotation : Quaternion.identity) * closedRot;
            Vector3 l = Quaternion.Inverse(closedWorld) * (world - transform.position);
            l.y = 0;
            return l;
        }

        /// <summary>Is the player inside the wedge the panel sweeps between two yaws (plus their body radius)?</summary>
        bool PlayerInSwing(Vector3 playerPos, float fromYaw, float toYaw)
        {
            const float bodyRadius = 0.35f;
            Vector3 l = ClosedSpace(playerPos);
            float dist = l.magnitude;
            if (dist > width + bodyRadius) return false;
            if (dist < bodyRadius) return true; // standing on the hinge
            // Yaw of the player around the hinge: Euler(0, a, 0) * +X = (cos a, 0, -sin a).
            float a = Mathf.Atan2(-l.z, l.x) * Mathf.Rad2Deg;
            float pad = Mathf.Asin(Mathf.Min(1f, bodyRadius / dist)) * Mathf.Rad2Deg;
            return a > Mathf.Min(fromYaw, toYaw) - pad && a < Mathf.Max(fromYaw, toYaw) + pad;
        }
    }
}
