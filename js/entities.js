/**
 * COMPATIBILITY LOADER SHIM (DEPRECATED: USE MODULAR FILES DIRECTLY)
 * entities.js has been modularized into:
 * - js/core/ (bullet.js, unit.js, polygon.js)
 * - js/gifts/ (rocket.js, laser-beam.js, cluster-bomb.js, mega-nuke.js)
 * - js/skills/ (sentry-turret.js, crescent-wave.js, flying-swarm.js, clone-army.js)
 */

if (typeof require !== "undefined") {
  const fs = require("fs");
  const path = require("path");
  const vm = require("vm");
  const baseDir = typeof __dirname !== "undefined" ? __dirname : path.resolve(__dirname || process.cwd(), "js");
  const candidateDirs = [
    typeof __dirname !== "undefined" ? __dirname : null,
    path.resolve(process.cwd(), "js"),
    path.resolve(__dirname || process.cwd(), "../js")
  ].filter(Boolean);

  const modules = [
    "core/bullet.js",
    "core/unit.js",
    "core/polygon.js",
    "gifts/rocket.js",
    "gifts/laser-beam.js",
    "gifts/cluster-bomb.js",
    "gifts/mega-nuke.js",
    "skills/sentry-turret.js",
    "skills/crescent-wave.js",
    "skills/flying-swarm.js",
    "skills/clone-army.js",
    "skills/ground-slam.js",
    "skills/flame-breath.js"
  ];

  for (const m of modules) {
    let found = false;
    for (const b of candidateDirs) {
      const full = path.join(b, m);
      if (fs.existsSync(full)) {
        const code = fs.readFileSync(full, "utf8");
        vm.runInThisContext(code, { filename: full });
        found = true;
        break;
      }
    }
  }
}
