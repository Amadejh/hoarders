using System;
using UnityEngine;

namespace Hoarders.Core
{
    /// <summary>Time of day. 1 in-game minute per real second at daySpeed 1 (GDD §14). Pass-out at 02:00 (26:00).</summary>
    public class GameClock : MonoBehaviour
    {
        public const float PassOutMinute = 26 * 60;

        public bool running = true;

        /// <summary>Raised once when the clock is at/after 02:00 (also right after loading such a save).
        /// The sleep system (Phase 9) handles it and moves time back to the morning, which re-arms it.</summary>
        public event Action PassedOut;

        bool passedOut;

        public float Minutes => Game.State?.time ?? 0;
        public float Hour => Minutes % 1440f / 60f;

        void Update()
        {
            var s = Game.State;
            if (!running || s == null) return;
            s.time += Time.deltaTime * s.settings.daySpeed;
            if (s.time < PassOutMinute) passedOut = false;
            else if (!passedOut) { passedOut = true; PassedOut?.Invoke(); }
        }

        public static string Format(float minutes)
        {
            int t = (int)(minutes % 1440f);
            return $"{t / 60:00}:{t % 60:00}";
        }
    }
}
