using System.Collections.Generic;
using Hoarders.Apartment;
using Hoarders.Characters;
using Hoarders.Cleaning;
using Hoarders.Economy;
using Hoarders.Jobs;
using Hoarders.Tools;
using Hoarders.World;
using UnityEngine;

namespace Hoarders.Core
{
    /// <summary>Every data definition in one place. Filled by Hoarders/Data/Rebuild All.</summary>
    [CreateAssetMenu(menuName = "Hoarders/Game Database")]
    public class GameDatabase : ScriptableObject
    {
        public List<ToolDef> tools = new();
        public List<TrashDef> trash = new();
        public List<BulkyDef> bulky = new();
        public List<ValuableDef> valuables = new();
        public List<PropertyDef> properties = new();
        public List<ShopItemDef> shopItems = new();
        public List<AdDef> ads = new();
        public List<FurnitureDef> furniture = new();
        public List<PaintDef> paints = new();
        public List<ClothingDef> clothing = new();
        public List<HairstyleDef> hairstyles = new();
        public List<WeatherDef> weather = new();

        // ponytail: linear scan over <30 items; build a dictionary if a hot path ever calls this per frame.
        public static T Find<T>(List<T> list, string id) where T : Def => list.Find(d => d.id == id);
    }
}
