using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Apartment
{
    [CreateAssetMenu(menuName = "Hoarders/Furniture")]
    public class FurnitureDef : Def
    {
        public string category;
        public int price;
        public int comfort;
        public float width, depth;
        public bool canSleep;
        [Tooltip("Rug-like: other furniture can stand on it.")] public bool flat;
        [Tooltip("Interaction, e.g. 'tv'. Empty = none.")] public string action;
    }
}
