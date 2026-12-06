using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Economy
{
    [CreateAssetMenu(menuName = "Hoarders/Ad")]
    public class AdDef : Def
    {
        public int price, days, power;
        public bool needsPhoto, usesSite;
        [TextArea] public string description;
    }
}
