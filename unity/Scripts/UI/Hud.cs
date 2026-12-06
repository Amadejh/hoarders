using System.Collections.Generic;
using Hoarders.Core;
using Hoarders.Player;
using Hoarders.Tools;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hoarders.UI
{
    /// <summary>Crosshair, interaction prompt ("E Talk to client"), hotbar and toasts. Phase 3 adds the rest of the HUD.</summary>
    [RequireComponent(typeof(UIDocument))]
    public class Hud : MonoBehaviour
    {
        [SerializeField] PlayerInteractor interactor;
        [SerializeField] ToolBelt belt;
        [SerializeField] PlayerMotor motor;
        [SerializeField] float toastSeconds = 3.2f;

        static readonly string[] KindClass = { "", "good", "bad", "gold" };

        VisualElement cross, prompt, hotbar, toasts;
        Label promptKey, promptText;
        int builtSlots = -1;
        readonly Dictionary<string, Label> channels = new();

        void OnEnable()
        {
            var root = GetComponent<UIDocument>().rootVisualElement;
            cross = root.Q("cross");
            prompt = root.Q("prompt");
            promptKey = root.Q<Label>("prompt-key");
            promptText = root.Q<Label>("prompt-text");
            hotbar = root.Q("hotbar");
            toasts = root.Q("toasts");
            belt.Changed += OnSlot;
            belt.EmptySlotPressed += OnEmptySlot;
            interactor.Toasted += Toast;
            interactor.CurrentChanged += OnTarget;
            motor.ViewToggled += OnViewToggled;
        }

        void OnDisable()
        {
            belt.Changed -= OnSlot;
            belt.EmptySlotPressed -= OnEmptySlot;
            interactor.Toasted -= Toast;
            interactor.CurrentChanged -= OnTarget;
            motor.ViewToggled -= OnViewToggled;
        }

        void Start()
        {
            // First-run hint: the full list lives in the pause menu.
            var c = interactor.Controls;
            Toast($"{PlayerControls.KeyLabel(c.Move)} move · {PlayerControls.KeyLabel(c.Interact)} interact · " +
                  $"{PlayerControls.KeyLabel(c.View)} view · {PlayerControls.KeyLabel(c.Pause)} menu", ToastKind.Info, "hint", 8f);
        }

        void Update()
        {
            var ia = interactor.Current;
            // Prompt text can change while aimed (door open → close); assigning the same string is a no-op for UI Toolkit.
            if (ia) promptText.text = ia.Prompt;
            cross.EnableInClassList("using", belt.Using);
            if (Game.Ready && belt.SlotCount != builtSlots) OnSlot(belt.Slot); // Tool Belt XL bought
        }

        void OnTarget(Interactable ia)
        {
            cross.EnableInClassList("act", ia);
            prompt.EnableInClassList("hidden", !ia);
            if (ia) promptKey.text = PlayerControls.KeyLabel(interactor.Controls.Interact); // follows rebinding
        }

        void OnViewToggled(bool third) => Toast(third ? "Third person (V to switch back)" : "First person", ToastKind.Info, "view");

        void OnEmptySlot(int slot) => Toast($"Slot {slot + 1} is empty. New tools go on your belt from the van.", ToastKind.Info, "slot");

        void OnSlot(int selected)
        {
            int count = belt.SlotCount;
            if (count != builtSlots)
            {
                hotbar.Clear();
                for (int i = 0; i < count; i++)
                {
                    var slot = new VisualElement();
                    slot.AddToClassList("slot");
                    var num = new Label((i + 1).ToString());
                    num.AddToClassList("num");
                    var name = new Label();
                    name.AddToClassList("name");
                    slot.Add(num);
                    slot.Add(name);
                    hotbar.Add(slot);
                }
                builtSlots = count;
            }
            for (int i = 0; i < count; i++)
            {
                var slot = hotbar[i];
                var def = belt.Def(i);
                slot.Q<Label>(className: "name").text = def ? def.shortName : "";
                slot.EnableInClassList("empty", !def);
                slot.EnableInClassList("sel", i == selected);
            }
        }

        public void Toast(string text, ToastKind kind, string channel) => Toast(text, kind, channel, toastSeconds);

        void Toast(string text, ToastKind kind, string channel, float seconds)
        {
            if (channel != null && channels.TryGetValue(channel, out var old)) old.RemoveFromHierarchy();
            var t = new Label(text);
            t.AddToClassList("toast");
            if (kind != ToastKind.Info) t.AddToClassList(KindClass[(int)kind]);
            t.AddToClassList("in");
            toasts.Add(t);
            if (channel != null) channels[channel] = t;
            while (toasts.childCount > 4) toasts.RemoveAt(0);
            t.schedule.Execute(() => t.RemoveFromClassList("in")).ExecuteLater(16); // next frame: slide in
            long ms = (long)(seconds * 1000);
            t.schedule.Execute(() => t.AddToClassList("out")).ExecuteLater(ms);
            t.schedule.Execute(() =>
            {
                t.RemoveFromHierarchy();
                if (channel != null && channels.TryGetValue(channel, out var cur) && cur == t) channels.Remove(channel);
            }).ExecuteLater(ms + 300);
        }
    }
}
