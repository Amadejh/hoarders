using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Cleaning
{
    [CreateAssetMenu(menuName = "Hoarders/Bulky")]
    public class BulkyDef : Def
    {
        [Tooltip("Cargo units.")] public int volume;
        public bool needsDolly;
        [Tooltip("Only spawns on crime jobs.")] public bool crime;
        public bool evidence;
    }
}
