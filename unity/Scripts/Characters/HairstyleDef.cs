using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Characters
{
    /// <summary>HAIRSTYLES and BEARDS in p4b_people.js (beards set isBeard).</summary>
    [CreateAssetMenu(menuName = "Hoarders/Hairstyle")]
    public class HairstyleDef : Def
    {
        public bool isBeard;
        public int price;
    }
}
