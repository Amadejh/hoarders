using System;
using System.Collections.Generic;
using Hoarders.Core;
using UnityEngine;

namespace Hoarders.Jobs
{
    [Serializable]
    public struct WallGap { public float pos, width; }

    [Serializable]
    public class InnerWall
    {
        public Vector2 from, to;
        public List<WallGap> gaps = new();
    }

    [Serializable]
    public struct FurnishSpot
    {
        public string furniture;
        public Vector2 pos;
        [Tooltip("Quarter turns.")] public int rot;
    }

    /// <summary>A job house (or the player's home). Mirrors PROPS / HOME in p3_world.js. Local coords in metres.</summary>
    [CreateAssetMenu(menuName = "Hoarders/Property")]
    public class PropertyDef : Def
    {
        public string number;
        public int tier;
        public int basePay;
        public bool crimeOnly;
        public bool isHome;

        [Header("Placement (prototype: along road, or absolute)")]
        public string road;
        [Range(0, 1)] public float roadFrac;
        public int roadSide;
        public float setback;
        public bool absolute;
        public Vector2 position;
        public float angle;

        [Header("Shell")]
        public float width, depth, height = 2.8f;
        public float doorOffset, doorWidth = 1.1f;
        public int stories = 1;
        public Color outerColor, roofColor, innerColor, floorColor;
        public string outerTexture, floorTexture;
        public bool chimney;

        public List<InnerWall> innerWalls = new();
        public List<FurnishSpot> furnish = new();

        public float Area => width * depth;
    }
}
