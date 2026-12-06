using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Economy
{
    /// <summary>ToolDepot catalog (SHOP in p7_ui.js) plus van upgrades from the Van app.</summary>
    [CreateAssetMenu(menuName = "Hoarders/Shop Item")]
    public class ShopItemDef : Def
    {
        public string category; // Tools, Gear, Bags, Van
        public int price;
        [TextArea] public string description;
        [Tooltip("Buying unlocks the ToolDef with this id.")] public bool isTool;
        [Tooltip("Upgrade level this item sets (bags / cargo / engine), 0 if not an upgrade.")] public int level;
    }
}
