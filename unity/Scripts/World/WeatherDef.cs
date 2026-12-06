using Hoarders.Core;
using UnityEngine;

namespace Hoarders.World
{
    [CreateAssetMenu(menuName = "Hoarders/Weather")]
    public class WeatherDef : Def
    {
        [Range(0, 1)] public float cover, rain, fog, wind;
        public bool lightning;
        [Tooltip("Forecast pick weight.")] public int weight;
    }
}
