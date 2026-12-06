using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Cleaning
{
    [CreateAssetMenu(menuName = "Hoarders/Valuable")]
    public class ValuableDef : Def
    {
        public int minValue, maxValue;
        [Tooltip("Goes straight to money instead of Finds.")] public bool cash;
    }
}
