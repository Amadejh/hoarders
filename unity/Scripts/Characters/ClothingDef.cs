using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Characters
{
    public enum ClothingSlot { Top, Pants, Shoes, Hat, Glasses, Accessory }

    [CreateAssetMenu(menuName = "Hoarders/Clothing")]
    public class ClothingDef : Def
    {
        public ClothingSlot slot;
        public int price;
    }
}
