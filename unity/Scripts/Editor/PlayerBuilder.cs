using Hoarders.Characters;
using Hoarders.Core;
using Hoarders.Player;
using Hoarders.Tools;
using Hoarders.UI;
using Hoarders.World;
using Unity.Cinemachine;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.UIElements;

namespace Hoarders.Editor
{
    /// <summary>
    /// Builds the Player prefab (controller, cameras, placeholder arms + tool models, HUD) and the grey-box TestRoom
    /// scene from code, so both stay reviewable and can be regenerated. Hoarders > Build > ...
    /// </summary>
    public static class PlayerBuilder
    {
        const string Root = "Assets/_Game/";
        const string PrefabPath = Root + "Prefabs/Player.prefab";
        const string ScenePath = Root + "Scenes/TestRoom.unity";
        const string MatDir = Root + "Materials/Greybox/";

        static int PlayerLayer => Layer("Player");
        static int VmLayer => Layer("Viewmodel");

        // =====================================================================================================
        [MenuItem("Hoarders/Build/Player Prefab")]
        public static void BuildPlayer()
        {
            var player = new GameObject("Player") { tag = "Player" };
            var cc = player.AddComponent<CharacterController>();
            cc.height = 1.8f; cc.radius = 0.32f; cc.center = new Vector3(0, 0.9f, 0);
            cc.stepOffset = 0.4f; cc.slopeLimit = 50f; cc.skinWidth = 0.04f; cc.minMoveDistance = 0;

            var controls = player.AddComponent<PlayerControls>();
            Set(controls, "asset", AssetDatabase.LoadAssetAtPath<InputActionAsset>(Root + "Input/HoardersControls.inputactions"));
            var motor = player.AddComponent<PlayerMotor>();
            var interactor = player.AddComponent<PlayerInteractor>();
            var belt = player.AddComponent<ToolBelt>();
            var steps = player.AddComponent<AudioSource>();
            steps.playOnAwake = false; steps.spatialBlend = 0;

            var camTarget = new GameObject("CameraTarget").transform;
            camTarget.SetParent(player.transform, false);
            camTarget.localPosition = new Vector3(0, 1.62f, 0);

            // ---- third-person placeholder body (Phase 8 swaps in the modular character)
            var avatar = new GameObject("Avatar").transform;
            avatar.SetParent(player.transform, false);
            var shirt = Mat("Sleeve", "#2f6f45");
            var skin = Mat("Skin", "#e0ac86");
            var jeans = Mat("Jeans", "#2e5e9a");
            var glove = Mat("Glove", "#2f7fe0", 0.35f);
            Segment(avatar, "Torso", new Vector3(0, 1.0f, 0), new Vector3(0, 1.42f, 0), 0.2f, shirt);
            Segment(avatar, "LegL", new Vector3(-0.1f, 0.12f, 0), new Vector3(-0.1f, 0.85f, 0), 0.08f, jeans);
            Segment(avatar, "LegR", new Vector3(0.1f, 0.12f, 0), new Vector3(0.1f, 0.85f, 0), 0.08f, jeans);
            Segment(avatar, "ArmL", new Vector3(-0.27f, 1.45f, 0), new Vector3(-0.3f, 0.95f, 0.02f), 0.055f, shirt);
            Segment(avatar, "ArmR", new Vector3(0.27f, 1.45f, 0), new Vector3(0.3f, 1.08f, 0.22f), 0.055f, shirt);
            Prim(PrimitiveType.Sphere, avatar, "Head", new Vector3(0, 1.66f, 0), Vector3.zero, new Vector3(0.24f, 0.27f, 0.25f), skin);
            Prim(PrimitiveType.Sphere, avatar, "HandR", new Vector3(0.3f, 1.05f, 0.27f), Vector3.zero, Vector3.one * 0.09f, glove);
            var avatarGrip = new GameObject("Grip").transform;
            avatarGrip.SetParent(avatar, false);
            avatarGrip.localPosition = new Vector3(0.3f, 1.05f, 0.27f);
            BuildTools(avatarGrip);
            SetLayer(avatar.gameObject, PlayerLayer);

            // ---- Cinemachine: first person (hard lock to the eye) + third person (shoulder cam with collision)
            var cams = new GameObject("Cameras").transform;
            cams.SetParent(player.transform, false);
            var fp = NewCam(cams, "FP Cam", camTarget);
            fp.gameObject.AddComponent<CinemachineHardLockToTarget>();
            fp.gameObject.AddComponent<CinemachineRotateWithFollowTarget>();
            var tp = NewCam(cams, "TP Cam", camTarget);
            var tpf = tp.gameObject.AddComponent<CinemachineThirdPersonFollow>();
            tpf.ShoulderOffset = new Vector3(0.45f, 0, 0); // prototype: 0.45 m right, 3.1 m back
            tpf.VerticalArmLength = 0; tpf.CameraSide = 1; tpf.CameraDistance = 3.1f;
            tpf.Damping = new Vector3(0.1f, 0.2f, 0.1f);
            var avoid = tpf.AvoidObstacles;
            avoid.Enabled = true; avoid.CollisionFilter = ~((1 << PlayerLayer) | (1 << VmLayer)); avoid.IgnoreTag = "Player";
            avoid.CameraRadius = 0.2f; avoid.DampingIntoCollision = 0; avoid.DampingFromCollision = 0.3f;
            tpf.AvoidObstacles = avoid;
            tp.enabled = false;

            // ---- output camera + overlay camera for the arms
            var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
            camGo.transform.SetParent(player.transform, false);
            camGo.transform.localPosition = camTarget.localPosition;
            var cam = camGo.AddComponent<Camera>();
            cam.nearClipPlane = 0.05f; cam.farClipPlane = 700; cam.fieldOfView = 70;
            cam.cullingMask = ~(1 << VmLayer);
            camGo.AddComponent<AudioListener>();
            var brain = camGo.AddComponent<CinemachineBrain>();
            brain.UpdateMethod = CinemachineBrain.UpdateMethods.LateUpdate;
            brain.DefaultBlend = new CinemachineBlendDefinition(CinemachineBlendDefinition.Styles.EaseInOut, 0.3f);
            var camData = cam.GetUniversalAdditionalCameraData();
            camData.renderPostProcessing = true;

            var vmCamGo = new GameObject("Viewmodel Camera");
            vmCamGo.transform.SetParent(camGo.transform, false);
            var vmCam = vmCamGo.AddComponent<Camera>();
            vmCam.fieldOfView = 55; vmCam.nearClipPlane = 0.01f; vmCam.farClipPlane = 5;
            vmCam.cullingMask = 1 << VmLayer;
            var vmData = vmCam.GetUniversalAdditionalCameraData();
            vmData.renderType = CameraRenderType.Overlay;
            vmData.renderShadows = false;
            vmData.renderPostProcessing = true;
            camData.cameraStack.Add(vmCam);

            // ---- first-person arms (placeholder) + tool models
            var vmGo = new GameObject("Viewmodel");
            vmGo.transform.SetParent(camGo.transform, false);
            var rig = new GameObject("Rig").transform;
            rig.SetParent(vmGo.transform, false);
            var leftArm = BuildArm(rig, "LeftArm", -1, glove, shirt);
            leftArm.localRotation = Quaternion.Euler(8, 12, -10);
            var rightArm = BuildArm(rig, "RightArm", 1, glove, shirt);
            rightArm.localPosition = new Vector3(0.2f, -0.22f, 0.42f);
            rightArm.localRotation = Quaternion.Euler(0, -8, 0);
            var grip = new GameObject("Grip").transform;
            grip.SetParent(rightArm, false);
            grip.localPosition = new Vector3(0, -0.005f, 0.05f);
            BuildTools(grip);
            SetLayer(vmGo, VmLayer);
            foreach (var r in vmGo.GetComponentsInChildren<Renderer>(true)) { r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; }

            var vm = vmGo.AddComponent<Viewmodel>();
            Set(vm, "motor", motor); Set(vm, "belt", belt); Set(vm, "input", controls);
            Set(vm, "rig", rig); Set(vm, "leftArm", leftArm); Set(vm, "rightArm", rightArm);
            Set(vm, "grip", grip); Set(vm, "avatarGrip", avatarGrip);

            // ---- wiring
            Set(motor, "cameraTarget", camTarget);
            Set(motor, "fpCamera", fp); Set(motor, "tpCamera", tp);
            Set(motor, "avatar", avatar); Set(motor, "footstepSource", steps);
            Set(interactor, "view", cam);
            SetMask(interactor, "aimMask", ~((1 << PlayerLayer) | (1 << VmLayer)));

            // ---- HUD (UI Toolkit)
            var hudGo = new GameObject("HUD");
            hudGo.transform.SetParent(player.transform, false);
            var doc = hudGo.AddComponent<UIDocument>();
            doc.panelSettings = PanelSettingsAsset();
            doc.visualTreeAsset = AssetDatabase.LoadAssetAtPath<VisualTreeAsset>(Root + "UI/Hud.uxml");
            var hud = hudGo.AddComponent<Hud>();
            Set(hud, "interactor", interactor); Set(hud, "belt", belt); Set(hud, "motor", motor);
            var pause = hudGo.AddComponent<PauseMenu>();
            Set(pause, "controls", controls); Set(pause, "motor", motor);

            player.layer = PlayerLayer;
            PrefabUtility.SaveAsPrefabAsset(player, PrefabPath);
            Object.DestroyImmediate(player);
            Debug.Log("[Hoarders] Built " + PrefabPath);
        }

        static CinemachineCamera NewCam(Transform parent, string name, Transform target)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            var c = go.AddComponent<CinemachineCamera>();
            c.Target.TrackingTarget = target;
            var lens = c.Lens; lens.FieldOfView = 70; lens.NearClipPlane = 0.05f; lens.FarClipPlane = 700; c.Lens = lens;
            return c;
        }

        /// <summary>Forearm + gloved hand. Root sits at the wrist; the sleeve runs back to an off-screen elbow.</summary>
        static Transform BuildArm(Transform parent, string name, int side, Material glove, Material sleeve)
        {
            var arm = new GameObject(name).transform;
            arm.SetParent(parent, false);
            Segment(arm, "Sleeve", new Vector3(0, -0.01f, -0.03f), new Vector3(0.12f * side, -0.36f, -0.4f), 0.05f, sleeve);
            Segment(arm, "Cuff", new Vector3(0, 0, -0.01f), new Vector3(0, -0.005f, -0.05f), 0.048f, glove);
            Prim(PrimitiveType.Sphere, arm, "Palm", new Vector3(0, 0, 0.04f), Vector3.zero, new Vector3(0.085f, 0.045f, 0.1f), glove);
            for (int i = 0; i < 4; i++)
            {
                float x = (-0.03f + i * 0.02f) * side;
                Segment(arm, "Finger" + i, new Vector3(x, 0.005f, 0.075f), new Vector3(x * 1.1f, -0.03f, 0.115f - Mathf.Abs(i - 1.5f) * 0.008f), 0.011f, glove);
            }
            Segment(arm, "Thumb", new Vector3(-0.04f * side, 0, 0.03f), new Vector3(-0.055f * side, 0.012f, 0.075f), 0.013f, glove);
            arm.localPosition = new Vector3(0.2f * side, -0.22f, 0.42f);
            return arm;
        }

        /// <summary>One model per tool id under <paramref name="grip"/> (Viewmodel shows the one matching the held tool).</summary>
        static void BuildTools(Transform grip)
        {
            var wood = Mat("Wood", "#b07a43");
            var dark = Mat("DarkPlastic", "#2b2f36");
            var grey = Mat("GreyPlastic", "#3a3f47");
            var yellow = Mat("YellowPlastic", "#f2c230");
            var metal = Mat("Metal", "#b9c0c8", 0.75f, 0.8f);
            var red = Mat("RedPlastic", "#d84b3a");
            var straw = Mat("Bristles", "#e9c77a");
            var blue = Mat("BluePlastic", "#3f7fd1");
            var cotton = Mat("MopCotton", "#e8e4d8");
            var green = Mat("ScourGreen", "#2f9e6a");

            Tool(grip, "hands");

            var sponge = Tool(grip, "sponge");
            Prim(PrimitiveType.Cube, sponge, "Foam", new Vector3(0, -0.035f, 0.05f), Vector3.zero, new Vector3(0.12f, 0.05f, 0.08f), yellow);
            Prim(PrimitiveType.Cube, sponge, "Scour", new Vector3(0, -0.067f, 0.05f), Vector3.zero, new Vector3(0.12f, 0.014f, 0.08f), green);

            // Long tools run down-left across the view toward the floor in front (prototype pose F = [-1, -.25, .05]).
            Vector3 down = new Vector3(-0.55f, -0.6f, 0.58f).normalized;
            var broom = Tool(grip, "broom");
            Segment(broom, "Shaft", -down * 0.15f, down * 1.25f, 0.016f, wood);
            Prim(PrimitiveType.Cube, broom, "Head", down * 1.27f, Vector3.zero, new Vector3(0.36f, 0.07f, 0.09f), red);
            Prim(PrimitiveType.Cube, broom, "Bristles", down * 1.27f + Vector3.down * 0.07f, Vector3.zero, new Vector3(0.34f, 0.09f, 0.08f), straw);

            var mop = Tool(grip, "mop");
            Segment(mop, "Shaft", -down * 0.15f, down * 1.2f, 0.015f, blue);
            Prim(PrimitiveType.Cylinder, mop, "Cap", down * 1.22f, Vector3.zero, new Vector3(0.07f, 0.03f, 0.07f), blue);
            for (int i = 0; i < 8; i++)
            {
                float a = i * Mathf.PI / 4;
                Vector3 top = down * 1.24f, off = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * 0.09f;
                Segment(mop, "Strand" + i, top, top + off + Vector3.down * 0.16f, 0.018f, cotton);
            }

            Vector3 fwdDown = new Vector3(0, -0.45f, 0.9f).normalized;
            var grabber = Tool(grip, "grabber");
            Prim(PrimitiveType.Cube, grabber, "Handle", new Vector3(0, -0.04f, 0.02f), Vector3.zero, new Vector3(0.03f, 0.1f, 0.05f), red);
            Segment(grabber, "Pole", Vector3.zero, fwdDown * 0.95f, 0.012f, metal);
            Prim(PrimitiveType.Cube, grabber, "JawL", fwdDown * 0.99f + new Vector3(-0.022f, 0, 0), Vector3.zero, new Vector3(0.012f, 0.03f, 0.07f), dark);
            Prim(PrimitiveType.Cube, grabber, "JawR", fwdDown * 0.99f + new Vector3(0.022f, 0, 0), Vector3.zero, new Vector3(0.012f, 0.03f, 0.07f), dark);

            var vac = Tool(grip, "vac");
            Prim(PrimitiveType.Cube, vac, "Grip", new Vector3(0, 0, 0.04f), Vector3.zero, new Vector3(0.05f, 0.05f, 0.09f), yellow);
            Segment(vac, "Wand", new Vector3(0, 0, 0.08f), fwdDown * 0.9f, 0.024f, grey);
            Prim(PrimitiveType.Cube, vac, "Nozzle", fwdDown * 0.92f, Vector3.zero, new Vector3(0.17f, 0.04f, 0.1f), dark);
            Segment(vac, "Hose", new Vector3(0, -0.02f, 0.0f), new Vector3(0.05f, -0.5f, -0.25f), 0.03f, dark);

            var washer = Tool(grip, "washer");
            Prim(PrimitiveType.Cube, washer, "Handle", new Vector3(0, -0.06f, 0.02f), new Vector3(-12, 0, 0), new Vector3(0.05f, 0.15f, 0.07f), dark);
            Prim(PrimitiveType.Cube, washer, "Body", new Vector3(0, 0.03f, 0.08f), Vector3.zero, new Vector3(0.07f, 0.07f, 0.24f), yellow);
            Segment(washer, "Lance", new Vector3(0, 0.03f, 0.2f), new Vector3(0, -0.06f, 0.95f), 0.01f, metal);
            Segment(washer, "Tip", new Vector3(0, -0.058f, 0.93f), new Vector3(0, -0.065f, 0.99f), 0.016f, dark);
        }

        static Transform Tool(Transform grip, string id)
        {
            var t = new GameObject(id).transform;
            t.SetParent(grip, false);
            t.gameObject.SetActive(false);
            return t;
        }

        static PanelSettings PanelSettingsAsset()
        {
            const string path = Root + "UI/HudPanel.asset";
            var ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(path);
            if (!ps)
            {
                ps = ScriptableObject.CreateInstance<PanelSettings>();
                AssetDatabase.CreateAsset(ps, path);
            }
            ps.themeStyleSheet = AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>(Root + "UI/HoardersTheme.tss");
            ps.scaleMode = PanelScaleMode.ScaleWithScreenSize;
            ps.referenceResolution = new Vector2Int(1920, 1080);
            ps.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
            ps.match = 0.5f;
            EditorUtility.SetDirty(ps);
            return ps;
        }

        // =====================================================================================================
        [MenuItem("Hoarders/Build/Test Room")]
        public static void BuildTestRoom()
        {
            if (!AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath)) BuildPlayer();
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Services, so the scene plays on its own (GameBootstrap skips itself if Boot already ran).
            var boot = new GameObject("GameBootstrap");
            boot.AddComponent<GameClock>();
            var gb = boot.AddComponent<GameBootstrap>();
            var guids = AssetDatabase.FindAssets("t:GameDatabase");
            if (guids.Length == 0) Debug.LogError("[Hoarders] No GameDatabase: run Hoarders > Data > Rebuild All first.");
            else Set(gb, "database", AssetDatabase.LoadAssetAtPath<GameDatabase>(AssetDatabase.GUIDToAssetPath(guids[0])));

            var sun = new GameObject("Sun").AddComponent<Light>();
            sun.type = LightType.Directional; sun.intensity = 1.6f; sun.shadows = LightShadows.Soft;
            sun.color = new Color(1f, 0.96f, 0.88f);
            sun.transform.rotation = Quaternion.Euler(48, -35, 0);
            var vol = new GameObject("Global Volume").AddComponent<Volume>();
            vol.isGlobal = true;
            vol.sharedProfile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(Root + "Settings/HoardersVolumeProfile.asset");

            var grass = Mat("Grass", "#6aa84f");
            var floor = Mat("FloorWood", "#c89a6a", 0.35f);
            var wall = Mat("WallCream", "#efe6d6");
            var trim = Mat("Trim", "#ffffff");
            var door = Mat("Door", "#8a5a3b", 0.3f);
            var crate = Mat("Crate", "#d9a35b");
            var stone = Mat("Stone", "#9aa3ad");
            var couch = Mat("Couch", "#d9653b");

            var world = new GameObject("Greybox").transform;
            Block(world, "Ground", new Vector3(0, -0.05f, 0), new Vector3(60, 0.1f, 60), grass);

            // ---- 8 x 6 m room, 2.8 m walls, doorway in the south wall (z = -3)
            var room = new GameObject("Room").transform; room.SetParent(world, false);
            Block(room, "Floor", new Vector3(0, 0.02f, 0), new Vector3(8, 0.04f, 6), floor);
            Block(room, "Ceiling", new Vector3(0, 2.85f, 0), new Vector3(8.4f, 0.1f, 6.4f), trim);
            Block(room, "WallN", new Vector3(0, 1.4f, 3.1f), new Vector3(8.4f, 2.8f, 0.2f), wall);
            Block(room, "WallE", new Vector3(4.1f, 1.4f, 0), new Vector3(0.2f, 2.8f, 6), wall);
            Block(room, "WallW", new Vector3(-4.1f, 1.4f, 0), new Vector3(0.2f, 2.8f, 6), wall);
            Block(room, "WallS_L", new Vector3(-1.9f, 1.4f, -3.1f), new Vector3(4.6f, 2.8f, 0.2f), wall);
            Block(room, "WallS_R", new Vector3(2.8f, 1.4f, -3.1f), new Vector3(2.8f, 2.8f, 0.2f), wall);
            Block(room, "WallS_Top", new Vector3(0.9f, 2.5f, -3.1f), new Vector3(1.0f, 0.6f, 0.2f), wall);

            var lamp = new GameObject("CeilingLight").AddComponent<Light>();
            lamp.transform.SetParent(room, false);
            lamp.transform.localPosition = new Vector3(0, 2.6f, 0);
            lamp.type = LightType.Point; lamp.range = 9; lamp.intensity = 4; lamp.color = new Color(1f, 0.9f, 0.75f); lamp.shadows = LightShadows.Soft;

            var hinge = new GameObject("Door").transform; hinge.SetParent(room, false);
            hinge.localPosition = new Vector3(0.42f, 0, -3.1f);
            hinge.gameObject.AddComponent<Door>();
            Block(hinge, "Panel", new Vector3(0.5f, 1.1f, 0), new Vector3(0.98f, 2.18f, 0.05f), door);
            Block(hinge, "Knob", new Vector3(0.88f, 1.0f, -0.05f), new Vector3(0.05f, 0.05f, 0.06f), stone);

            Block(room, "Table", new Vector3(-2.2f, 0.4f, 1.5f), new Vector3(1.4f, 0.8f, 0.8f), crate);
            Block(room, "Couch", new Vector3(2.4f, 0.35f, 2.2f), new Vector3(2.2f, 0.7f, 0.9f), couch);
            Block(room, "Shelf", new Vector3(-3.7f, 1.0f, -1.2f), new Vector3(0.45f, 2.0f, 1.6f), crate);
            for (int i = 0; i < 4; i++) Block(room, "Box" + i, new Vector3(-0.6f + i * 0.55f, 0.2f + (i % 2) * 0.4f, 1.6f), new Vector3(0.45f, 0.4f, 0.45f), crate);

            // ---- outside: stairs, ramp, crates to jump on, a pillar to test the shoulder-cam collision
            var yard = new GameObject("Yard").transform; yard.SetParent(world, false);
            for (int i = 0; i < 6; i++) Block(yard, "Step" + i, new Vector3(8, 0.1f + i * 0.2f, -6 + i * 0.35f), new Vector3(2, 0.2f + i * 0.4f, 0.35f), stone);
            Block(yard, "Landing", new Vector3(8, 0.6f, -2.9f), new Vector3(2, 1.2f, 2.2f), stone);
            var ramp = Block(yard, "Ramp", new Vector3(-8, 0.55f, -6), new Vector3(2, 0.1f, 5), stone);
            ramp.transform.localRotation = Quaternion.Euler(-13, 0, 0);
            Block(yard, "CrateA", new Vector3(3.5f, 0.4f, -7), new Vector3(0.8f, 0.8f, 0.8f), crate);
            Block(yard, "CrateB", new Vector3(4.5f, 0.6f, -7.6f), new Vector3(1.2f, 1.2f, 1.2f), crate);
            Block(yard, "Pillar", new Vector3(-3, 1.5f, -8), new Vector3(0.6f, 3, 0.6f), stone);

            // ---- a stand-in client to test "E Talk to client"
            var client = new GameObject("Client").transform; client.SetParent(world, false);
            client.localPosition = new Vector3(-1.6f, 0, -4.2f);
            client.localRotation = Quaternion.Euler(0, 160, 0);
            Segment(client, "Body", new Vector3(0, 0.45f, 0), new Vector3(0, 1.35f, 0), 0.22f, Mat("ClientShirt", "#8e44ad"));
            Prim(PrimitiveType.Sphere, client, "Head", new Vector3(0, 1.65f, 0), Vector3.zero, new Vector3(0.24f, 0.27f, 0.25f), Mat("Skin", "#e0ac86"));
            var col = client.gameObject.AddComponent<CapsuleCollider>();
            col.center = new Vector3(0, 0.9f, 0); col.height = 1.8f; col.radius = 0.3f;
            var talk = client.gameObject.AddComponent<TalkTarget>();
            SetStrings(talk, "lines", "Oh! You're the cleaner? Come in, come in.", "Don't mind the mess. Well... do mind it, that's the job.", "Careful with the boxes, some of that is Grandma's.");

            var p = (GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath));
            p.transform.position = new Vector3(0.9f, 0, -7.5f);

            EditorSceneManager.SaveScene(scene, ScenePath);
            // Listed after Boot so builds can include it; Boot stays scene 0.
            var list = new System.Collections.Generic.List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
            if (!list.Exists(e => e.path == ScenePath)) { list.Add(new EditorBuildSettingsScene(ScenePath, true)); EditorBuildSettings.scenes = list.ToArray(); }
            Debug.Log("[Hoarders] Built " + ScenePath);
        }

        // =====================================================================================================
        static int Layer(string name)
        {
            int l = LayerMask.NameToLayer(name);
            if (l < 0) throw new System.InvalidOperationException($"Layer '{name}' is missing. Add it in Project Settings > Tags and Layers.");
            return l;
        }

        static Material Mat(string name, string hex, float smooth = 0.2f, float metallic = 0)
        {
            string path = MatDir + name + ".mat";
            var m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (!m) { m = new Material(Shader.Find("Universal Render Pipeline/Lit")); AssetDatabase.CreateAsset(m, path); }
            ColorUtility.TryParseHtmlString(hex, out var c);
            m.SetColor("_BaseColor", c);
            m.SetFloat("_Smoothness", smooth);
            m.SetFloat("_Metallic", metallic);
            m.enableInstancing = true;
            EditorUtility.SetDirty(m);
            return m;
        }

        static GameObject Prim(PrimitiveType type, Transform parent, string name, Vector3 pos, Vector3 euler, Vector3 scale, Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            Object.DestroyImmediate(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos; go.transform.localEulerAngles = euler; go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        /// <summary>Capsule from a to b (local space) with the given radius.</summary>
        static GameObject Segment(Transform parent, string name, Vector3 a, Vector3 b, float radius, Material mat)
        {
            var go = Prim(PrimitiveType.Capsule, parent, name, (a + b) * 0.5f, Vector3.zero, Vector3.one, mat);
            float len = Vector3.Distance(a, b);
            go.transform.localRotation = Quaternion.FromToRotation(Vector3.up, (b - a).normalized);
            go.transform.localScale = new Vector3(radius * 2, (len + radius * 2) * 0.5f, radius * 2);
            return go;
        }

        /// <summary>Static box with a collider (grey-box geometry).</summary>
        static GameObject Block(Transform parent, string name, Vector3 pos, Vector3 size, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos; go.transform.localScale = size;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            go.isStatic = parent.GetComponentInParent<Door>() == null;
            return go;
        }

        static void SetLayer(GameObject go, int layer)
        {
            foreach (var t in go.GetComponentsInChildren<Transform>(true)) t.gameObject.layer = layer;
        }

        static void Set(Object target, string field, Object value)
        {
            var so = new SerializedObject(target);
            var p = so.FindProperty(field) ?? throw new System.ArgumentException($"{target.GetType().Name}.{field} not found");
            p.objectReferenceValue = value;
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        static void SetMask(Object target, string field, int mask)
        {
            var so = new SerializedObject(target);
            so.FindProperty(field).intValue = mask;
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        static void SetStrings(Object target, string field, params string[] values)
        {
            var so = new SerializedObject(target);
            var p = so.FindProperty(field);
            p.arraySize = values.Length;
            for (int i = 0; i < values.Length; i++) p.GetArrayElementAtIndex(i).stringValue = values[i];
            so.ApplyModifiedPropertiesWithoutUndo();
        }
    }
}
