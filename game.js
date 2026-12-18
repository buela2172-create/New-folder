(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // HUD elements
  const hudLevel = document.getElementById("hud-level");
  const hudMission = document.getElementById("hud-mission");
  const hudFound = document.getElementById("hud-found");
  const hudSurvivors = document.getElementById("hud-survivors");
  const hudBatteryBar = document.getElementById("hud-battery-bar");
  const hudBatteryText = document.getElementById("hud-battery-text");
  const hudTime = document.getElementById("hud-time");
  const hudScore = document.getElementById("hud-score");
  const statusMsg = document.getElementById("status-msg");

  // Overlays & buttons
  const overlayStart = document.getElementById("overlay-start");
  const overlayClear = document.getElementById("overlay-level-clear");
  const overlayEnd = document.getElementById("overlay-end");
  const btnStart = document.getElementById("btn-start");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnRestartLevel = document.getElementById("btn-restart-level");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnSound = document.getElementById("btn-sound");
  const btnRestart = document.getElementById("btn-restart");
  const levelButtons = document.querySelectorAll(".lvl-btn");
  let selectedStartLevel = 0;
  let unlockedMaxLevel = 3; // Level 5 (index 4) unlocks after completing Level 4

  const clearTitle = document.getElementById("clear-title");
  const clearDesc = document.getElementById("clear-desc");
  const clearRescued = document.getElementById("clear-rescued");
  const clearBonus = document.getElementById("clear-bonus");
  const clearScore = document.getElementById("clear-score");

  const endTag = document.getElementById("end-tag");
  const endTitle = document.getElementById("end-title");
  const endDesc = document.getElementById("end-desc");
  const endScore = document.getElementById("end-score");
  const endLevels = document.getElementById("end-levels");

  // Audio synthesizer (Web Audio API)
  let soundEnabled = true;
  let audioCtx = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let motorOsc = null;
  let motorGain = null;

  function ensureAudio() {
    if (!audioCtx && soundEnabled) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
  }

  function startBGM() {
    if (bgmTimer || !soundEnabled) return;
    const notes = [220, 261.63, 293.66, 329.63, 293.66, 261.63];
    bgmTimer = setInterval(() => {
      if (!soundEnabled || gameState !== "playing") return;
      const freq = notes[bgmStep % notes.length];
      bgmStep++;
      playTone(freq, 0.35, "sine", 0.025);
    }, 450);
  }

  function stopBGM() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function updateMotorSound(active) {
    if (!soundEnabled || !active) {
      if (motorGain && audioCtx) {
        motorGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.05);
      }
      return;
    }
    ensureAudio();
    if (!audioCtx) return;
    if (!motorOsc) {
      motorOsc = audioCtx.createOscillator();
      motorGain = audioCtx.createGain();
      motorOsc.type = "triangle";
      motorOsc.frequency.setValueAtTime(95, audioCtx.currentTime);
      motorGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      motorOsc.connect(motorGain);
      motorGain.connect(audioCtx.destination);
      motorOsc.start();
    }
    motorGain.gain.setTargetAtTime(0.022, audioCtx.currentTime, 0.05);
  }

  function playLevelCompleteSound() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.22, "triangle", 0.1), i * 110);
    });
  }

  function playTone(freq, duration, type = "sine", vol = 0.08) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playRescueSound() {
    playTone(523.25, 0.12, "triangle", 0.1);
    setTimeout(() => playTone(659.25, 0.12, "triangle", 0.1), 90);
    setTimeout(() => playTone(783.99, 0.2, "triangle", 0.12), 180);
  }

  function playPingSound() {
    playTone(880, 0.25, "sine", 0.06);
  }

  function playPickupSound() {
    playTone(600, 0.1, "sine", 0.08);
    setTimeout(() => playTone(900, 0.15, "sine", 0.08), 80);
  }

  function playHitSound() {
    playTone(150, 0.18, "sawtooth", 0.07);
  }

  // Level Definitions
  const LEVELS = [
    {
      id: 1,
      name: "Forest Search",
      desc: "Objective: Find & rescue all 3 hidden hikers in the forest.",
      bg: "#163020",
      accent: "#2d5a3c",
      survivorCount: 3,
      timeLimit: 90,
      batteryDrain: 1.5,
      windX: 0,
      windY: 0,
      darkness: 0.15,
      hazardType: "trees",
      hazardCount: 18
    },
    {
      id: 2,
      name: "Flood Rescue",
      desc: "Objective: Rescue 4 stranded residents from the flooded town.",
      bg: "#0f2e47",
      accent: "#1d4e73",
      survivorCount: 4,
      timeLimit: 95,
      batteryDrain: 1.8,
      windX: 14,
      windY: 6,
      darkness: 0.14,
      hazardType: "debris",
      hazardCount: 16
    },
    {
      id: 3,
      name: "Mountain Rescue",
      desc: "Objective: Navigate mountain ridges & rescue 5 climbers.",
      bg: "#263342",
      accent: "#dce7f2",
      survivorCount: 5,
      timeLimit: 110,
      batteryDrain: 1.9,
      windX: -22,
      windY: 8,
      darkness: 0.2,
      hazardType: "rocks",
      hazardCount: 16
    },
    {
      id: 4,
      name: "City Emergency",
      desc: "Objective: Search damaged city blocks & rescue 6 survivors.",
      bg: "#1f242d",
      accent: "#3a4252",
      survivorCount: 6,
      timeLimit: 120,
      batteryDrain: 2.1,
      windX: 8,
      windY: -8,
      darkness: 0.28,
      hazardType: "rubble",
      hazardCount: 18
    },
    {
      id: 5,
      name: "Final Rescue Mission",
      desc: "Objective: Final nighttime storm! Rescue all 8 survivors.",
      bg: "#0b101b",
      accent: "#1e293b",
      survivorCount: 8,
      timeLimit: 135,
      batteryDrain: 2.3,
      windX: -25,
      windY: 14,
      darkness: 0.62,
      hazardType: "storm",
      hazardCount: 20
    }
  ];

  // Game State
  const keys = {};
  let gameState = "start"; // start | playing | level_clear | game_over | victory
  let currentLevelIdx = 0;
  let score = 0;
  let remainingTime = 90;
  let lastTime = 0;

  const drone = {
    x: 480,
    y: 290,
    vx: 0,
    vy: 0,
    radius: 16,
    speed: 260,
    battery: 100,
    rotorAngle: 0,
    tilt: 0,
    bob: 0,
    invulnTimer: 0
  };

  let survivors = [];
  let hazards = [];
  let pickups = [];
  let particles = [];
  let chargingStation = { x: 480, y: 290, radius: 34 };
  let radarPulse = { active: false, radius: 0, maxRadius: 420, cooldown: 0 };

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function initLevel(idx) {
    currentLevelIdx = idx;
    const lvl = LEVELS[idx];

    drone.x = canvas.width / 2;
    drone.y = canvas.height / 2;
    drone.vx = 0;
    drone.vy = 0;
    drone.battery = 100;
    drone.invulnTimer = 1.0;
    remainingTime = lvl.timeLimit;

    chargingStation = { x: canvas.width / 2, y: canvas.height / 2, radius: 34 };

    radarPulse.active = false;
    radarPulse.radius = 0;
    radarPulse.cooldown = 0;

    survivors = [];
    hazards = [];
    pickups = [];
    particles = [];

    // Spawn hazards away from center
    for (let i = 0; i < lvl.hazardCount; i++) {
      let hx, hy;
      let tries = 0;
      do {
        hx = randRange(50, canvas.width - 50);
        hy = randRange(50, canvas.height - 50);
        tries++;
      } while (dist(hx, hy, drone.x, drone.y) < 110 && tries < 20);

      hazards.push({
        x: hx,
        y: hy,
        radius: randRange(18, 30),
        type: lvl.hazardType,
        phase: randRange(0, Math.PI * 2)
      });
    }

    // Spawn survivors
    for (let i = 0; i < lvl.survivorCount; i++) {
      let sx, sy;
      let tries = 0;
      do {
        sx = randRange(55, canvas.width - 55);
        sy = randRange(55, canvas.height - 55);
        tries++;
      } while (
        (dist(sx, sy, drone.x, drone.y) < 130 ||
          hazards.some((h) => dist(sx, sy, h.x, h.y) < h.radius + 26) ||
          survivors.some((s) => dist(sx, sy, s.x, s.y) < 80)) &&
        tries < 30
      );

      survivors.push({
        x: sx,
        y: sy,
        detected: false,
        detectAnim: 0,
        rescued: false,
        progress: 0,
        pulse: randRange(0, Math.PI * 2),
        revealedTimer: 0
      });
    }

    // Spawn 3 battery/med-pad pickups (Easy difficulty)
    for (let i = 0; i < 3; i++) {
      pickups.push({
        x: randRange(70, canvas.width - 70),
        y: randRange(70, canvas.height - 70),
        collected: false,
        bob: randRange(0, Math.PI * 2)
      });
    }

    // Ambient weather particles
    const pCount = lvl.id === 3 || lvl.id === 5 ? 55 : 22;
    for (let i = 0; i < pCount; i++) {
      particles.push({
        x: randRange(0, canvas.width),
        y: randRange(0, canvas.height),
        size: randRange(1.5, 3.5),
        speed: randRange(25, 65)
      });
    }

    updateHUD();
    statusMsg.textContent = `Level ${lvl.id}: ${lvl.name} — ${lvl.desc}`;
  }

  function updateHUD() {
    const lvl = LEVELS[currentLevelIdx];
    const foundCount = survivors.filter((s) => s.detected || s.rescued).length;
    const rescuedCount = survivors.filter((s) => s.rescued).length;

    hudLevel.textContent = `${lvl.id} / ${LEVELS.length}`;
    hudMission.textContent = lvl.name;
    hudFound.textContent = `${foundCount} / ${lvl.survivorCount}`;
    hudSurvivors.textContent = `${rescuedCount} / ${lvl.survivorCount}`;

    const bat = Math.max(0, Math.round(drone.battery));
    hudBatteryText.textContent = `${bat}%`;
    hudBatteryBar.style.width = `${bat}%`;
    hudBatteryBar.style.background =
      bat > 50 ? "#22c55e" : bat > 25 ? "#f59e0b" : "#ef4444";

    hudScore.textContent = score;
    const mins = String(Math.floor(remainingTime / 60)).padStart(2, "0");
    const secs = String(Math.ceil(remainingTime % 60) % 60).padStart(2, "0");
    hudTime.textContent = `${mins}:${secs}`;
    hudTime.style.color = remainingTime <= 15 ? "#ef4444" : "#ffffff";
  }

  function triggerRadar() {
    if (radarPulse.cooldown > 0 || gameState !== "playing") return;
    radarPulse.active = true;
    radarPulse.radius = 10;
    radarPulse.cooldown = 2.0;
    playPingSound();
    statusMsg.textContent = "Radar ping sent! Survivors highlighted.";
  }

  function showOverlay(overlay) {
    overlayStart.classList.remove("active");
    overlayClear.classList.remove("active");
    overlayEnd.classList.remove("active");
    if (overlay) overlay.classList.add("active");
  }

  function update(dt) {
    if (gameState !== "playing") return;

    remainingTime = Math.max(0, remainingTime - dt);
    const lvl = LEVELS[currentLevelIdx];

    if (remainingTime <= 0) {
      gameState = "game_over";
      endTag.textContent = "TIME EXPIRED";
      endTag.className = "panel-tag";
      endTitle.textContent = "Mission Time Up";
      endDesc.textContent = `Time ran out during ${lvl.name}. Try using Spacebar Radar Ping to locate survivors faster!`;
      endScore.textContent = score;
      endLevels.textContent = `${currentLevelIdx} / ${LEVELS.length}`;
      btnRestartLevel.style.display = "inline-block";
      showOverlay(overlayEnd);
      updateHUD();
      return;
    }

    // Drone movement (stopped if battery is 0)
    let ax = 0;
    let ay = 0;
    if (drone.battery > 0) {
      if (keys["ArrowUp"] || keys["KeyW"]) ay -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) ay += 1;
      if (keys["ArrowLeft"] || keys["KeyA"]) ax -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) ax += 1;
    }

    if (ax !== 0 && ay !== 0) {
      const inv = 1 / Math.SQRT2;
      ax *= inv;
      ay *= inv;
    }

    const isMoving = ax !== 0 || ay !== 0;
    updateMotorSound(isMoving && drone.battery > 0);
    const targetVx = drone.battery > 0 ? ax * drone.speed + lvl.windX : 0;
    const targetVy = drone.battery > 0 ? ay * drone.speed + lvl.windY : 0;
    drone.vx += (targetVx - drone.vx) * Math.min(1, dt * 10);
    drone.vy += (targetVy - drone.vy) * Math.min(1, dt * 10);
    drone.tilt += ((ax * 0.18) - drone.tilt) * Math.min(1, dt * 10);
    drone.bob += dt * 4;

    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;

    // Keep inside bounds
    drone.x = Math.max(drone.radius + 8, Math.min(canvas.width - drone.radius - 8, drone.x));
    drone.y = Math.max(drone.radius + 8, Math.min(canvas.height - drone.radius - 8, drone.y));

    if (drone.battery > 0) {
      drone.rotorAngle += dt * 22;
    }
    if (drone.invulnTimer > 0) drone.invulnTimer -= dt;

    // Battery drain while moving
    if (isMoving && drone.battery > 0) {
      drone.battery = Math.max(0, drone.battery - lvl.batteryDrain * 2.2 * dt);
    }

    // Charging station recharge
    if (dist(drone.x, drone.y, chargingStation.x, chargingStation.y) <= chargingStation.radius) {
      if (drone.battery < 100) {
        drone.battery = Math.min(100, drone.battery + 28 * dt);
        statusMsg.textContent = `Recharging at station... (${Math.round(drone.battery)}%)`;
      }
    } else if (drone.battery <= 0) {
      statusMsg.textContent = "BATTERY EMPTY! Movement stopped until recharged.";
    } else if (drone.battery <= 25) {
      statusMsg.textContent = "LOW BATTERY WARNING! Return to Charging Station.";
    }

    // Radar pulse
    if (radarPulse.cooldown > 0) radarPulse.cooldown -= dt;
    if (radarPulse.active) {
      radarPulse.radius += 380 * dt;
      survivors.forEach((s) => {
        if (!s.rescued && dist(drone.x, drone.y, s.x, s.y) <= radarPulse.radius) {
          if (!s.detected) {
            s.detected = true;
            s.detectAnim = 1.0;
            score += 25;
            updateHUD();
          }
          s.revealedTimer = 3.5;
        }
      });
      if (radarPulse.radius >= radarPulse.maxRadius) {
        radarPulse.active = false;
      }
    }

    // Hazard collisions (gentle knockback + small battery penalty)
    if (drone.invulnTimer <= 0) {
      for (const h of hazards) {
        const d = dist(drone.x, drone.y, h.x, h.y);
        if (d < drone.radius + h.radius - 4) {
          drone.battery = Math.max(0, drone.battery - 8);
          drone.invulnTimer = 1.0;
          const angle = Math.atan2(drone.y - h.y, drone.x - h.x);
          drone.x += Math.cos(angle) * 24;
          drone.y += Math.sin(angle) * 24;
          playHitSound();
          statusMsg.textContent = "Caution! Obstacle hit (-8% battery).";
          break;
        }
      }
    }

    // Pickups
    for (const p of pickups) {
      p.bob += dt * 3;
      if (!p.collected && dist(drone.x, drone.y, p.x, p.y) < drone.radius + 16) {
        p.collected = true;
        drone.battery = Math.min(100, drone.battery + 30);
        score += 50;
        playPickupSound();
        statusMsg.textContent = "Battery Pad collected (+30% battery, +50 pts)!";
      }
    }

    // Survivors rescue
    let allRescued = true;
    for (const s of survivors) {
      s.pulse += dt * 4;
      if (s.detectAnim > 0) s.detectAnim = Math.max(0, s.detectAnim - dt * 1.4);
      if (s.revealedTimer > 0) s.revealedTimer -= dt;
      if (!s.rescued) {
        allRescued = false;
        const d = dist(drone.x, drone.y, s.x, s.y);
        if (!s.detected && d < 130) {
          s.detected = true;
          s.detectAnim = 1.0;
          score += 25;
          updateHUD();
          playTone(720, 0.14, "sine", 0.08);
          statusMsg.textContent = "Survivor detected! (+25 pts) Hover over SOS to rescue.";
        }
        if (d < 42) {
          s.progress += dt / 0.75; // 0.75s hover to rescue
          if (s.progress >= 1) {
            s.rescued = true;
            score += 100;
            playRescueSound();
            statusMsg.textContent = "Survivor safely airlifted! (+100 pts)";
          }
        } else {
          s.progress = Math.max(0, s.progress - dt * 0.8);
        }
      }
    }

    // Weather particles
    for (const pt of particles) {
      pt.x += (lvl.windX * 0.8 + 10) * dt;
      pt.y += (pt.speed + lvl.windY * 0.5) * dt;
      if (pt.x > canvas.width) pt.x = 0;
      if (pt.x < 0) pt.x = canvas.width;
      if (pt.y > canvas.height) pt.y = 0;
      if (pt.y < 0) pt.y = canvas.height;
    }

    // Check level clear
    if (allRescued) {
      updateMotorSound(false);
      playLevelCompleteSound();
      const batteryBonus = Math.round(drone.battery * 2);
      score += batteryBonus;
      if (currentLevelIdx === 3) {
        unlockedMaxLevel = 4;
        const lvl5Btn = document.querySelector('.lvl-btn[data-level="4"]');
        if (lvl5Btn) {
          lvl5Btn.disabled = false;
          lvl5Btn.title = "";
        }
      }
      if (currentLevelIdx === LEVELS.length - 1) {
        gameState = "victory";
        endTag.textContent = "ALL MISSIONS COMPLETE";
        endTag.className = "panel-tag success";
        endTitle.textContent = "Hero of the Skies!";
        endDesc.textContent = "You rescued every survivor across all 5 disaster zones.";
        endScore.textContent = score;
        endLevels.textContent = `${LEVELS.length} / ${LEVELS.length}`;
        btnRestartLevel.style.display = "none";
        showOverlay(overlayEnd);
      } else {
        gameState = "level_clear";
        clearTitle.textContent = `Level ${lvl.id}: ${lvl.name} Cleared!`;
        clearDesc.textContent = "All survivors in this sector have been safely airlifted.";
        clearRescued.textContent = `${lvl.survivorCount} / ${lvl.survivorCount}`;
        clearBonus.textContent = `+${batteryBonus}`;
        clearScore.textContent = score;
        showOverlay(overlayClear);
      }
    }

    updateHUD();
  }

  function drawBackground(lvl) {
    ctx.fillStyle = lvl.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Level-specific terrain accents
    if (lvl.id === 2) {
      // Flooded town houses/rooftops & water ripples
      const houses = [
        [95, 90, 64, 46],
        [760, 110, 72, 50],
        [140, 420, 68, 48],
        [720, 410, 64, 46]
      ];
      for (const [hx, hy, hw, hh] of houses) {
        ctx.fillStyle = "#334155";
        ctx.fillRect(hx, hy, hw, hh);
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(hx + 4, hy + 4, hw - 8, hh - 8);
      }
      ctx.strokeStyle = "rgba(125, 211, 252, 0.16)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(120 * i + 60, 140 + (i % 3) * 140, 28, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (lvl.id === 3) {
      // Mountain ridges & narrow paths
      ctx.fillStyle = "rgba(226, 232, 240, 0.08)";
      ctx.fillRect(0, 120, canvas.width, 32);
      ctx.fillRect(0, 420, canvas.width, 32);
      ctx.fillStyle = "rgba(30, 70, 42, 0.35)";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(90 + i * 160, 70 + (i % 2) * 440, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (lvl.id === 4) {
      // City roads & damaged buildings
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(0, canvas.height / 2 - 24, canvas.width, 48);
      ctx.fillRect(canvas.width / 2 - 24, 0, 48, canvas.height);
      const buildings = [
        [70, 65, 80, 55],
        [790, 75, 90, 60],
        [85, 430, 85, 60],
        [780, 420, 85, 65]
      ];
      for (const [bx, by, bw, bh] of buildings) {
        ctx.fillStyle = "#2b3340";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#475569";
        ctx.strokeRect(bx, by, bw, bh);
      }
    } else if (lvl.id === 5) {
      // Combined disaster zone: damaged buildings + forest patches
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(75, 70, 75, 50);
      ctx.fillRect(800, 440, 80, 55);
      ctx.fillStyle = "#143322";
      ctx.beginPath();
      ctx.arc(820, 110, 34, 0, Math.PI * 2);
      ctx.arc(120, 460, 36, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawChargingStation() {
    ctx.save();
    ctx.translate(chargingStation.x, chargingStation.y);

    ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
    ctx.beginPath();
    ctx.arc(0, 0, chargingStation.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, chargingStation.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#4ade80";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚡ CHARGE", 0, chargingStation.radius + 14);
    ctx.restore();
  }

  function drawHazards() {
    for (const h of hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      if (h.type === "trees") {
        ctx.fillStyle = "#1e462a";
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2d6a3e";
        ctx.beginPath();
        ctx.arc(-3, -3, h.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.type === "debris") {
        ctx.fillStyle = "#7c5a3c";
        ctx.fillRect(-h.radius * 0.8, -h.radius * 0.4, h.radius * 1.6, h.radius * 0.8);
        ctx.strokeStyle = "#a37b56";
        ctx.strokeRect(-h.radius * 0.8, -h.radius * 0.4, h.radius * 1.6, h.radius * 0.8);
      } else if (h.type === "rocks") {
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.arc(-4, -5, h.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.type === "rubble") {
        ctx.fillStyle = "#475569";
        ctx.fillRect(-h.radius * 0.7, -h.radius * 0.7, h.radius * 1.4, h.radius * 1.4);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Storm cloud / lightning hazard
        ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, -8);
        ctx.lineTo(4, 0);
        ctx.lineTo(-2, 0);
        ctx.lineTo(5, 9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPickups() {
    for (const p of pickups) {
      if (p.collected) continue;
      const yOff = Math.sin(p.bob) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + yOff);
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#86efac";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+", 0, 1);
      ctx.restore();
    }
  }

  function drawSurvivors() {
    for (const s of survivors) {
      if (s.rescued) continue;

      if (!s.detected) {
        // Hidden survivor: faint shimmer only
        ctx.fillStyle = "rgba(249, 115, 22, 0.18)";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const pulseSize = 16 + Math.sin(s.pulse) * 5;

      // Detection burst animation
      if (s.detectAnim > 0) {
        const burstR = 16 + (1 - s.detectAnim) * 44;
        ctx.strokeStyle = `rgba(56, 189, 248, ${s.detectAnim})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, burstR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Highlighted SOS ring
      ctx.strokeStyle = s.revealedTimer > 0 ? "#38bdf8" : "rgba(251, 146, 60, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, pulseSize, 0, Math.PI * 2);
      ctx.stroke();

      // Survivor marker
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SOS", s.x, s.y - 14);

      // Rescue progress arc
      if (s.progress > 0) {
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.progress);
        ctx.stroke();
      }
    }
  }

  function drawDrone() {
    const bobOffset = Math.sin(drone.bob) * 2.5;
    ctx.save();
    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(drone.x + 4, drone.y + 16, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(drone.x, drone.y + bobOffset);
    ctx.rotate(drone.tilt);

    if (drone.invulnTimer > 0 && Math.floor(drone.invulnTimer * 10) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    // Arms
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, 14);
    ctx.moveTo(14, -14);
    ctx.lineTo(-14, 14);
    ctx.stroke();

    // Rotors
    const rotors = [
      [-14, -14],
      [14, -14],
      [-14, 14],
      [14, 14]
    ];
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    for (const [rx, ry] of rotors) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(drone.rotorAngle);
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Body
    ctx.fillStyle = "#ff6b2b";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Compass arrow toward nearest unrescued survivor
    let nearest = null;
    let bestDist = Infinity;
    for (const s of survivors) {
      if (!s.rescued) {
        const d = dist(drone.x, drone.y, s.x, s.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = s;
        }
      }
    }
    if (nearest) {
      const ang = Math.atan2(nearest.y - drone.y, nearest.x - drone.x);
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(18, -5);
      ctx.lineTo(18, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawLightingAndParticles(lvl) {
    // Weather particles
    ctx.fillStyle = lvl.id === 3 ? "rgba(255,255,255,0.7)" : "rgba(200,220,255,0.3)";
    for (const pt of particles) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Darkness / spotlight overlay
    if (lvl.darkness > 0) {
      const grad = ctx.createRadialGradient(
        drone.x,
        drone.y,
        70,
        drone.x,
        drone.y,
        lvl.id === 5 ? 210 : 320
      );
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(1, `rgba(5, 10, 18, ${lvl.darkness})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Radar pulse ring
    if (radarPulse.active) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(drone.x, drone.y, radarPulse.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function render() {
    const lvl = LEVELS[currentLevelIdx];
    drawBackground(lvl);
    drawChargingStation();
    drawHazards();
    drawPickups();
    drawSurvivors();
    drawDrone();
    drawLightingAndParticles(lvl);

    if (gameState === "playing" && drone.battery <= 25) {
      const isZero = drone.battery <= 0;
      ctx.save();
      ctx.fillStyle = isZero ? "rgba(220, 38, 38, 0.88)" : "rgba(234, 88, 12, 0.85)";
      ctx.fillRect(canvas.width / 2 - 190, 14, 380, 30);
      ctx.strokeStyle = "#fecaca";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width / 2 - 190, 14, 380, 30);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        isZero ? "⚠ BATTERY EMPTY — MOVEMENT STOPPED" : "⚠ LOW BATTERY — RETURN TO CHARGING STATION",
        canvas.width / 2,
        29
      );
      ctx.restore();
    }
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "Space") {
      e.preventDefault();
      triggerRadar();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  // Touch controls
  document.querySelectorAll(".touch-btn").forEach((btn) => {
    const code = btn.dataset.key;
    const setKey = (val) => {
      keys[code] = val;
    };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      setKey(true);
    });
    btn.addEventListener("pointerup", () => setKey(false));
    btn.addEventListener("pointerleave", () => setKey(false));
    btn.addEventListener("pointercancel", () => setKey(false));
  });

  const btnTouchRadar = document.getElementById("btn-touch-radar");
  if (btnTouchRadar) {
    btnTouchRadar.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerRadar();
    });
  }

  levelButtons.forEach((btn) => {
    const lvlIdx = Number(btn.dataset.level) || 0;
    if (lvlIdx > unlockedMaxLevel) {
      btn.disabled = true;
      btn.title = "Complete Level 4 to unlock";
    }
    btn.addEventListener("click", () => {
      if (lvlIdx > unlockedMaxLevel) return;
      levelButtons.forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedStartLevel = lvlIdx;
    });
  });

  btnStart.addEventListener("click", () => {
    score = 0;
    initLevel(selectedStartLevel);
    gameState = "playing";
    startBGM();
    showOverlay(null);
  });

  btnNextLevel.addEventListener("click", () => {
    initLevel(currentLevelIdx + 1);
    gameState = "playing";
    startBGM();
    showOverlay(null);
  });

  btnRestartLevel.addEventListener("click", () => {
    initLevel(currentLevelIdx);
    gameState = "playing";
    startBGM();
    showOverlay(null);
  });

  btnPlayAgain.addEventListener("click", () => {
    score = 0;
    initLevel(0);
    gameState = "playing";
    startBGM();
    showOverlay(null);
  });

  btnRestart.addEventListener("click", () => {
    initLevel(currentLevelIdx);
    gameState = "playing";
    startBGM();
    showOverlay(null);
  });

  btnSound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    btnSound.textContent = soundEnabled ? "🔊" : "🔇";
    if (!soundEnabled) {
      updateMotorSound(false);
      stopBGM();
    } else if (gameState === "playing") {
      startBGM();
    }
  });

  // Initialize first level preview
  initLevel(0);
  requestAnimationFrame(loop);
})();
