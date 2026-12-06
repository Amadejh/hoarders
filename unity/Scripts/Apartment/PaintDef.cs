using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Apartment
{
    public enum PaintKind { Wall, Floor, Van }

    /// <summary>WALL_PAINTS / FLOORS / VAN_PAINTS in p5_items.js. Id is the hex colour (that's what the save stores).</summary>
    [CreateAssetMenu(menuName = "Hoarders/Paint")]
    public class PaintDef : Def
    {
        public PaintKind kind;
        public Color color;
        public int price;
    }
}
