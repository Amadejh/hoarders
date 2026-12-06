using Hoarders.Player;
using UnityEngine;

namespace Hoarders.Characters
{
    /// <summary>Someone you can talk to: E shows one of their lines as a toast. Phase 2's client builds on this.</summary>
    public class TalkTarget : Interactable
    {
        [SerializeField] string who = "client";
        [SerializeField] string[] lines = { "Oh! You're the cleaner? Come in, come in." };

        int next;

        public override string Prompt => "Talk to " + who;

        public override void Interact(PlayerInteractor player)
        {
            if (lines.Length == 0 || string.IsNullOrEmpty(who)) return;
            // Speaker name in front; one toast per speaker, so mashing E replaces instead of stacking.
            string name = char.ToUpper(who[0]) + who.Substring(1);
            player.Toast($"{name}: {lines[next]}", ToastKind.Info, channel: "talk:" + GetInstanceID());
            next = (next + 1) % lines.Length;
        }
    }
}
