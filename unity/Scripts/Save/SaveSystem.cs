using System;
using System.Collections.Generic;
using System.IO;
using Hoarders.Core;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace Hoarders.Save
{
    /// <summary>
    /// JSON saves in persistentDataPath/Saves/. Versioned: older saves run through Migrations on load.
    /// A save that can't be loaded is never overwritten: it is renamed to &lt;slot&gt;.corrupt-&lt;time&gt;.json first.
    /// </summary>
    public class SaveSystem
    {
        static readonly JsonSerializerSettings WriteSettings = new() { Formatting = Formatting.Indented };

        static readonly JsonSerializerSettings ReadSettings = new()
        {
            // Replace, not append into, the defaults GameState's constructor puts in lists.
            ObjectCreationHandling = ObjectCreationHandling.Replace,
            // A JSON null keeps the C# default, so a hand-edited "ownedTools": null can't leave a null list.
            NullValueHandling = NullValueHandling.Ignore,
        };

        /// <summary>Key = version to migrate FROM. Each step edits the raw JSON and bumps "version".</summary>
        public static readonly Dictionary<int, Action<JObject>> Migrations = new();

        public string Dir { get; }

        public SaveSystem(string dir = null)
        {
            Dir = dir ?? Path.Combine(Application.persistentDataPath, "Saves");
        }

        public string PathFor(string slot) => Path.Combine(Dir, slot + ".json");
        public string BackupFor(string slot) => PathFor(slot) + ".bak";
        public bool Exists(string slot) => File.Exists(PathFor(slot)) || File.Exists(BackupFor(slot));

        // Slots whose file we failed to load but could not move aside. Saving to them would push the player's
        // file into .bak and destroy the good backup, so Save refuses until the game restarts.
        readonly HashSet<string> locked = new();

        public bool IsLocked(string slot) => locked.Contains(slot);

        public void Save(GameState state, string slot)
        {
            if (locked.Contains(slot))
                throw new InvalidOperationException($"Save slot '{slot}' is locked: its file could not be loaded and was kept untouched.");
            Directory.CreateDirectory(Dir);
            state.version = GameState.CurrentVersion;
            string path = PathFor(slot), tmp = path + ".tmp";
            using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None))
            using (var w = new StreamWriter(fs))
            {
                w.Write(JsonConvert.SerializeObject(state, WriteSettings));
                w.Flush();
                fs.Flush(true); // on disk before the swap, so a power cut can't leave an empty main file
            }
            // Atomic swap so a crash mid-write never leaves a half-written save.
            if (File.Exists(path)) File.Replace(tmp, path, BackupFor(slot));
            else File.Move(tmp, path);
        }

        /// <summary>
        /// Loads the slot, falling back to the .bak.
        /// - Corrupt file (unparseable JSON / bad data): moved aside to *.corrupt-*.json; then the .bak is tried.
        /// - Anything else (newer version, migration problem, locked/unreadable file, unknown error): the file is left
        ///   untouched and the slot is locked, so a fresh game can't overwrite it.
        /// - Corrupt file that can't be moved aside: slot locked.
        /// Throws if nothing loads; the caller may start fresh. Save is safe for any slot that isn't locked.
        /// </summary>
        public GameState Load(string slot)
        {
            string path = PathFor(slot), bak = BackupFor(slot);
            Exception mainError;
            try { return FromJson(File.ReadAllText(path)); }
            catch (Exception e) when (e is FileNotFoundException or DirectoryNotFoundException) { mainError = e; }
            catch (Exception e) when (!IsCorrupt(e)) { throw Lock(slot, path, e); }
            catch (Exception e) { mainError = e; }

            if (File.Exists(path) && !Quarantine(path)) throw Lock(slot, path, mainError);
            if (!File.Exists(bak)) throw new InvalidDataException($"Save '{slot}' unreadable: {mainError.Message}", mainError);
            try
            {
                var state = FromJson(File.ReadAllText(bak));
                Debug.LogWarning($"[Hoarders] Save '{slot}' was unreadable ({mainError.Message}); restored from backup.");
                return state;
            }
            catch (Exception e) when (!IsCorrupt(e)) { throw Lock(slot, bak, e); }
            catch (Exception e)
            {
                if (!Quarantine(bak)) throw Lock(slot, bak, e);
                throw new InvalidDataException($"Save '{slot}' and its backup are unreadable: {mainError.Message} / {e.Message}", mainError);
            }
        }

        /// <summary>Only these mean "the file's content is garbage". Everything else is treated as "don't touch it".</summary>
        static bool IsCorrupt(Exception e) =>
            e is JsonException or FormatException or InvalidCastException or OverflowException or ArgumentException;

        Exception Lock(string slot, string file, Exception cause)
        {
            locked.Add(slot);
            return new InvalidDataException($"Save '{slot}' ({Path.GetFileName(file)}) can't be loaded and was left untouched; saving to this slot is disabled: {cause.Message}", cause);
        }

        static bool Quarantine(string file)
        {
            string dest = $"{file}.corrupt-{DateTime.Now:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}.json";
            try { File.Move(file, dest); }
            catch (Exception e) { Debug.LogError($"[Hoarders] Could not move unreadable save {file} aside: {e.Message}"); return false; }
            Debug.LogWarning($"[Hoarders] Kept unreadable save as {dest}");
            return true;
        }

        public static GameState FromJson(string json)
        {
            var obj = JObject.Parse(json);
            int v = obj.Value<int?>("version") ?? 0;
            if (v > GameState.CurrentVersion)
                throw new SaveTooNewException($"Save version {v} is newer than this game ({GameState.CurrentVersion}).");
            while (v < GameState.CurrentVersion)
            {
                if (!Migrations.TryGetValue(v, out var step))
                    throw new SaveMigrationException($"No migration from save version {v}.");
                // A bug in a migration is our fault, not a corrupt file: report it as a migration failure.
                try { step(obj); }
                catch (Exception e) { throw new SaveMigrationException($"Migration from save version {v} failed: {e.Message}", e); }
                int next = obj.Value<int?>("version") ?? v;
                if (next <= v) throw new SaveMigrationException($"Migration from version {v} did not bump the version.");
                v = next;
            }
            var state = obj.ToObject<GameState>(JsonSerializer.Create(ReadSettings));
            // NullValueHandling only covers properties; drop null elements a hand-edited file may have in lists.
            state.photos.RemoveAll(x => x == null); state.offers.RemoveAll(x => x == null);
            state.finds.RemoveAll(x => x == null); state.furniture.RemoveAll(x => x == null);
            state.ads.RemoveAll(x => x == null); state.log.RemoveAll(x => x == null);
            state.wx?.q.RemoveAll(x => x == null);
            foreach (var list in new[] { state.ownedTools, state.paints, state.walls, state.floors, state.wardrobe, state.furnStore,
                                         state.site?.photos, state.look?.acc })
                list?.RemoveAll(x => x == null);
            // The hotbar is fixed-size (6, slot 0 = hands); a hand-edited or old file may have it short or null.
            var hb = state.hotbar ?? Array.Empty<string>();
            if (hb.Length != 6) Array.Resize(ref hb, 6);
            hb[0] = "hands";
            state.hotbar = hb;
            return state;
        }
    }

    public class SaveTooNewException : Exception
    {
        public SaveTooNewException(string message) : base(message) { }
    }

    public class SaveMigrationException : Exception
    {
        public SaveMigrationException(string message, Exception inner = null) : base(message, inner) { }
    }
}
