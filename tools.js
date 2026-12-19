(function () {
  const btnEl = document.getElementById("free-dl"); if (!btnEl) return;
  const NS = "nolandev";
  const T = (s, c) => (c ? { text: s, color: c } : { text: s });
  const btn = (label, o) => {
    const b = { label: T(label), width: o.width || 150 };
    if (o.tip) b.tooltip = T(o.tip);
    if (o.code !== undefined) b.action = { type: "minecraft:run_command", command: "trigger nd_tools set " + o.code };
    else if (o.cmd) b.action = { type: "minecraft:run_command", command: o.cmd };
    else if (o.show) b.action = { type: "minecraft:show_dialog", dialog: NS + ":" + o.show };
    else if (o.url) b.action = { type: "minecraft:open_url", url: o.url };
    return b;
  };
  const files = {};
  const json = (p, d) => { files[p] = JSON.stringify(d, null, 1); };
  const dialog = (name, title, body, actions, cols, stay, back) => {
    const d = { type: "minecraft:multi_action", title: T(title, "aqua"),
      body: body ? [{ type: "minecraft:plain_message", contents: T(body), width: 300 }] : [],
      columns: cols, actions: actions, can_close_with_escape: true, pause: false,
      after_action: stay ? "none" : "close" };
    d.exit_action = back ? btn("◀ Back", { show: "tools/main" }) : { label: T("Close"), width: 150 };
    json("data/" + NS + "/dialog/tools/" + name + ".json", d);
  };
  json("pack.mcmeta", { pack: { description: "§bNolan Dev World Tools§r - free\n§7Time, weather, world settings and biome finder",
    pack_format: 80, supported_formats: { min_inclusive: 80, max_inclusive: 300 }, min_format: 80, max_format: 300 } });
  dialog("main", "Nolan Dev World Tools", "Change the world without typing commands. Press Esc or Close to hide this.", [
    btn("☀ Time of day", { show: "tools/time" }), btn("☁ Weather", { show: "tools/weather" }),
    btn("⚙ World settings", { show: "tools/world" }), btn("🧭 Find a biome", { show: "tools/biomes" }),
    btn("✚ Player", { show: "tools/player" }), btn("nolandev.store", { url: "https://nolandev.store", tip: "Shaders by Nolan Dev" })], 2, true, false);
  const TIMES = [["Sunrise", 1, 23000], ["Morning", 2, 1000], ["Noon", 3, 6000], ["Golden hour", 4, 11200], ["Sunset", 5, 12300],
    ["Blue hour", 6, 13100], ["Night", 7, 15000], ["Midnight", 8, 18000]];
  dialog("time", "Time of day", "Pick a moment. The sky changes behind this window, so you can watch it.",
    TIMES.map(t => btn(t[0], { code: t[1] })).concat([btn("⏸ Freeze time", { code: 9, tip: "Stop the sun and moon where they are" }), btn("▶ Let time run", { code: 10 })]), 2, true, true);
  dialog("weather", "Weather", "", [btn("Clear", { code: 20 }), btn("Rain", { code: 21 }), btn("Thunderstorm", { code: 22 }),
    btn("⏸ Keep this weather", { code: 23 }), btn("▶ Let weather change", { code: 24 })], 2, true, true);
  dialog("world", "World settings", "", [btn("Peaceful", { code: 30 }), btn("Easy", { code: 31 }), btn("Normal", { code: 32 }), btn("Hard", { code: 33 }),
    btn("Keep inventory: ON", { code: 40 }), btn("Keep inventory: OFF", { code: 41 }), btn("Mobs spawn: OFF", { code: 42 }), btn("Mobs spawn: ON", { code: 43 }),
    btn("Mob griefing: OFF", { code: 44, tip: "Creepers and endermen cannot break blocks" }), btn("Mob griefing: ON", { code: 45 }),
    btn("Fire spreads: OFF", { code: 46 }), btn("Fire spreads: ON", { code: 47 })], 2, true, true);
  dialog("player", "Player", "", [btn("Creative", { code: 50 }), btn("Survival", { code: 51 }), btn("Spectator", { code: 52 }), btn("Adventure", { code: 53 }),
    btn("Night vision ON", { code: 54 }), btn("Night vision OFF", { code: 55 }), btn("Heal and feed", { code: 56 }), btn("Clear effects", { code: 57 })], 2, true, true);
  const BIOMES = "cherry_grove meadow plains sunflower_plains flower_forest forest birch_forest dark_forest pale_garden taiga old_growth_pine_taiga snowy_plains snowy_taiga ice_spikes grove jagged_peaks frozen_peaks desert badlands savanna jungle bamboo_jungle swamp mangrove_swamp mushroom_fields beach lush_caves deep_dark".split(" ");
  const nice = b => b.split("_").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
  dialog("biomes", "Find a biome", "Shows where the nearest one is in chat; click the green coordinates there to go. Needs cheats on in this world (the game will ask you to confirm).",
    BIOMES.map(b => btn(nice(b), { cmd: "locate biome minecraft:" + b, width: 100 })), 4, false, true);
  json("data/minecraft/tags/dialog/quick_actions.json", { values: [NS + ":tools/main"] });
  json("data/minecraft/tags/dialog/pause_screen_additions.json", { values: [NS + ":tools/main"] });
  json("data/minecraft/tags/function/load.json", { values: [NS + ":tools/load"] });
  json("data/minecraft/tags/function/tick.json", { values: [NS + ":tools/tick"] });
  files["data/" + NS + "/function/tools/load.mcfunction"] = 'scoreboard objectives add nd_tools trigger\ntellraw @a [{"text":"Nolan Dev World Tools","color":"aqua"},{"text":" ready. Open it with the Quick Actions key (G) or from the pause menu.","color":"gray"}]\n';
  files["data/" + NS + "/function/tools/tick.mcfunction"] = "scoreboard players enable @a nd_tools\nexecute as @a[scores={nd_tools=1..}] at @s run function nolandev:tools/act\n";
  const ACTS = {};
  TIMES.forEach(t => { ACTS[t[1]] = ["time set " + t[2]]; });
  Object.assign(ACTS, { 9: ["gamerule advance_time false"], 10: ["gamerule advance_time true"], 20: ["weather clear"], 21: ["weather rain"], 22: ["weather thunder"],
    23: ["gamerule advance_weather false"], 24: ["gamerule advance_weather true"], 30: ["difficulty peaceful"], 31: ["difficulty easy"], 32: ["difficulty normal"], 33: ["difficulty hard"],
    40: ["gamerule keep_inventory true"], 41: ["gamerule keep_inventory false"], 42: ["gamerule spawn_mobs false"], 43: ["gamerule spawn_mobs true"],
    44: ["gamerule mob_griefing false"], 45: ["gamerule mob_griefing true"], 46: ["gamerule fire_spread_radius_around_player 0"], 47: ["gamerule fire_spread_radius_around_player 128"],
    50: ["gamemode creative @s"], 51: ["gamemode survival @s"], 52: ["gamemode spectator @s"], 53: ["gamemode adventure @s"],
    54: ["effect give @s minecraft:night_vision infinite 0 true"], 55: ["effect clear @s minecraft:night_vision"],
    56: ["effect give @s minecraft:instant_health 1 10 true", "effect give @s minecraft:saturation 1 10 true"], 57: ["effect clear @s"] });
  const codes = Object.keys(ACTS).map(Number).sort((a, b) => a - b);
  codes.forEach(c => {
    files["data/" + NS + "/function/tools/a/" + c + ".mcfunction"] = ACTS[c].join("\n") + "\n";
    files["data/" + NS + "/tags/function/a" + c + ".json"] = JSON.stringify({ values: [{ id: NS + ":tools/a/" + c, required: false }] });
  });
  files["data/" + NS + "/function/tools/act.mcfunction"] = codes.map(c => "execute if score @s nd_tools matches " + c + " run function #" + NS + ":a" + c).join("\n") +
    '\ntitle @s actionbar {"text":"Done","color":"aqua"}\nscoreboard players set @s nd_tools 0\n';
  files["README.txt"] = "NOLAN DEV WORLD TOOLS  -  free, by Nolan Dev (nolandev.store)\n\nA menu inside the game for changing the world without typing commands: time of day, weather, world settings,\nplayer, and a biome finder. It is a DATA PACK (only a data pack can change the world) and works with any shader or none.\n\nHOW TO ADD IT\n  New world: Create New World > More > Data Packs, drag this zip in, move it to Selected.\n  Existing world: put this zip in .minecraft/saves/<your world>/datapacks/ and load the world (or /reload).\n\nHOW TO OPEN THE MENU\n  Press the Quick Actions key (G unless you changed it), or pause and click \"Nolan Dev World Tools\".\n  Want it on N? Options > Controls > Key Binds > \"Quick Actions\". Press Esc or Close to hide it.\n\nTime, weather, world settings and player buttons work without cheats. \"Find a biome\" needs cheats on.\n";

  const CRC = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function makeZip(map) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    Object.keys(map).forEach(name => {
      const nb = enc.encode(name), data = enc.encode(map[name]), crc = crc32(data);
      const common = [].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x5A21), u32(crc), u32(data.length), u32(data.length), u16(nb.length), u16(0));
      const local = new Uint8Array([].concat(u32(0x04034b50), common)); parts.push(local, nb, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(off))), nb);
      off += local.length + nb.length + data.length;
    });
    const csize = central.reduce((s, p) => s + p.length, 0), count = Object.keys(map).length;
    const end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(count), u16(count), u32(csize), u32(off), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: "application/zip" });
  }
  window.NOLAN_FREE_FILES = files;
  btnEl.addEventListener("click", () => {
    const url = URL.createObjectURL(makeZip(files));
    const a = document.createElement("a"); a.href = url; a.download = "Nolan-Dev-World-Tools.zip";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
})();
