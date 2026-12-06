using UnityEngine;

namespace Hoarders.Player
{
    /// <summary>
    /// Anything the player can press E on (doors, client, van, shops, bed...). Put it on the object with the
    /// collider or any parent of it. The HUD shows "[E] {Prompt}" while it's aimed at and within reach.
    /// </summary>
    public abstract class Interactable : MonoBehaviour
    {
        [Tooltip("Max distance from the player's eye, in metres.")]
        [SerializeField] float reach = 2.6f;

        public float Reach => reach;

        /// <summary>Verb phrase after the key, e.g. "Talk to client". Empty = not interactable right now.</summary>
        public abstract string Prompt { get; }

        public abstract void Interact(PlayerInteractor player);
    }
}
