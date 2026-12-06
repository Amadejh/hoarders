using System;
using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Tools
{
    public enum ToolKind { Pick, Scrub, Vac }

    /// <summary>How the first-person hands animate while the tool is used.</summary>
    public enum UseAnim { Pick, Scrub, Sweep, Vacuum, Spray }

    [Flags] public enum MessTarget { None = 0, Stain = 1, Dust = 2 }

    [CreateAssetMenu(menuName = "Hoarders/Tool")]
    public class ToolDef : Def
    {
        public string shortName;
        public ToolKind kind;
        public float reach;
        [Tooltip("Pick cooldown in seconds (pick tools only).")] public float cooldown;
        public float power;
        public float radius;
        public MessTarget targets;
        public UseAnim useAnim;
    }
}
