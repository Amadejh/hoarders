using Hoarders.Core;
using Hoarders.Player;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hoarders.UI
{
    /// <summary>
    /// Esc menu: freezes time, frees the cursor, edits settings (sensitivity, volume, view), save &amp; quit.
    /// Also opens by itself when the window loses focus, so nothing runs on behind a free cursor.
    /// </summary>
    [RequireComponent(typeof(UIDocument))]
    public class PauseMenu : MonoBehaviour
    {
        [SerializeField] PlayerControls controls;
        [SerializeField] PlayerMotor motor;

        public bool Paused { get; private set; }

        VisualElement root, panel, quitWarn;
        Slider sens, vol;
        Toggle tp;
        bool wired, settingsDirty, quitArmed;

        void OnEnable()
        {
            root = GetComponent<UIDocument>().rootVisualElement;
            panel = root.Q("pause");
            quitWarn = root.Q("quit-warn");
            sens = root.Q<Slider>("sens");
            vol = root.Q<Slider>("vol");
            tp = root.Q<Toggle>("tp");
            if (wired) return; // UIDocument keeps its tree across disable/enable; don't stack callbacks
            wired = true;
            root.Q<Button>("resume").clicked += () => SetPaused(false);
            root.Q<Button>("quit").clicked += Quit;
            sens.RegisterValueChangedCallback(e => { if (Game.Ready) { Game.State.settings.sens = e.newValue; settingsDirty = true; } });
            vol.RegisterValueChangedCallback(e => { if (Game.Ready) { Game.State.settings.vol = e.newValue; settingsDirty = true; } AudioListener.volume = e.newValue; });
            tp.RegisterValueChangedCallback(e => { motor.SetView(e.newValue, byPlayer: true); settingsDirty = true; });
        }

        void Start()
        {
            if (Game.Ready) AudioListener.volume = Game.State.settings.vol;
            SetPaused(false);
        }

        void Update()
        {
            // Read Pause directly: it must work while gameplay input is blocked.
            if (controls.Pause.WasPressedThisFrame()) SetPaused(!Paused);
        }

        void OnApplicationFocus(bool focus)
        {
            if (!focus && !Paused) SetPaused(true); // alt-tab: stop the world, the player resumes deliberately
        }

        void OnDisable()
        {
            if (!Paused) return;
            Time.timeScale = 1; // never leave the game frozen if this object goes away
            controls.SetBlocked(this, false);
        }

        public void SetPaused(bool on)
        {
            Paused = on;
            Time.timeScale = on ? 0 : 1;
            controls.SetBlocked(this, on);
            LockCursor(!on);
            panel.EnableInClassList("hidden", !on);
            root.EnableInClassList("paused", on);
            quitArmed = false;
            quitWarn.AddToClassList("hidden");
            if (on)
            {
                if (Game.Ready)
                {
                    sens.SetValueWithoutNotify(Game.State.settings.sens);
                    vol.SetValueWithoutNotify(Game.State.settings.vol);
                }
                tp.SetValueWithoutNotify(motor.ThirdPerson);
            }
            else
            {
                // Drop button focus so Space/Enter in game can't "click" Resume or Quit again.
                root.focusController?.focusedElement?.Blur();
                if (settingsDirty && Game.TrySave()) settingsDirty = false; // settings survive a crash or editor stop
            }
        }

        static void LockCursor(bool locked)
        {
            UnityEngine.Cursor.lockState = locked ? CursorLockMode.Locked : CursorLockMode.None;
            UnityEngine.Cursor.visible = !locked;
        }

        void Quit()
        {
            // A failed save never quits silently: the first press warns, a second press quits anyway.
            if (!quitArmed && !Game.TrySave())
            {
                quitArmed = true;
                quitWarn.RemoveFromClassList("hidden");
                return;
            }
#if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
#else
            Application.Quit();
#endif
        }
    }
}
