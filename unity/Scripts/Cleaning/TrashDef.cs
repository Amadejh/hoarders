using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Cleaning
{
    [CreateAssetMenu(menuName = "Hoarders/Trash")]
    public class TrashDef : Def
    {
        [Tooltip("Bag units.")] public int volume;
        [Tooltip("Spawn weight.")] public int weight;
        [Tooltip("Rough size in metres (prototype `s`).")] public float size;
        [Tooltip("Only spawns on crime jobs.")] public bool crime;
        public bool evidence;
    }
}
