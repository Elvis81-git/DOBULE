const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Colors for players
const PLAYER_COLORS = [
  '#ff3366', // Neon Pink
  '#33ccff', // Neon Blue
  '#33ff66', // Neon Green
  '#ffcc00', // Neon Yellow
  '#ff6633', // Neon Orange
  '#cc33ff', // Neon Purple
  '#00ffff', // Neon Teal
  '#ff3333'  // Neon Red
];

// Level Configurations
const LEVELS = [
  // LEVEL 1: Welcome to Coop (基本關卡：跳躍與收集)
  {
    platforms: [
      { x: 0, y: 750, w: 1200, h: 50 }, // 地板
      { x: 200, y: 600, w: 300, h: 30 },
      { x: 550, y: 460, w: 200, h: 30 },
      { x: 850, y: 600, w: 300, h: 30 }
    ],
    spikes: [],
    buttons: [],
    gates: [],
    blocks: [],
    movingPlatforms: [],
    key: { x: 640, y: 400, w: 24, h: 24, collected: false },
    door: { x: 1050, y: 670, w: 50, h: 80 },
    spawn: { x: 100, y: 700 }
  },
  // LEVEL 2: Stacking and Switches (踩踏機關與高台配合)
  {
    platforms: [
      { x: 0, y: 750, w: 1200, h: 50 }, // 地板
      { x: 180, y: 560, w: 160, h: 30 }  // 左側高台 (提高到 560，高190，單人跳不到，雙人疊高剛好)
    ],
    spikes: [],
    buttons: [
      // 按鈕 1：在高台上，踩上去開啟中央的藍色門
      { id: 'btn_blue_1', x: 240, y: 550, w: 40, h: 10, color: '#33ccff', pressed: false, targetGateId: 'gate_blue' },
      // 按鈕 2：在地板右側，用來接替讓踩按鈕的人也能通過
      { id: 'btn_blue_2', x: 550, y: 740, w: 40, h: 10, color: '#33ccff', pressed: false, targetGateId: 'gate_blue' }
    ],
    gates: [
      // 藍色機關門：擋在 380 的位置
      { id: 'gate_blue', x: 380, y: 650, w: 30, h: 100, color: '#33ccff', isOpen: false }
    ],
    blocks: [],
    movingPlatforms: [],
    key: { x: 800, y: 710, w: 24, h: 24, collected: false },
    door: { x: 1050, y: 670, w: 50, h: 80 },
    spawn: { x: 100, y: 700 }
  },
  // LEVEL 3: 同步跳躍：地平線交響曲 (Rhythm Synced Jump & Blackout)
  {
    platforms: [
      { x: 0, y: 720, w: 1200, h: 80 }, // 地板
      { x: 570, y: 560, w: 60, h: 20 }  // 鑰匙高台
    ],
    spikes: [
      // 致命電鋸 (由 ceiling spikes 模擬掉落)
      { id: 'ceil_spikes', x: 0, y: -450, w: 1200, h: 500 },
      // 兩個路障針刺，強迫在跳躍節奏中行進
      { x: 380, y: 705, w: 40, h: 15 },
      { x: 780, y: 705, w: 40, h: 15 }
    ],
    buttons: [],
    gates: [],
    blocks: [],
    movingPlatforms: [],
    key: { x: 588, y: 520, w: 24, h: 24, collected: false },
    door: { x: 1100, y: 640, w: 50, h: 80 },
    spawn: { x: 80, y: 650 }
  },
  // LEVEL 4: 磁力雙子星：正負相吸 (Polarized Attraction & Repulsion)
  {
    platforms: [
      { x: 0, y: 750, w: 1200, h: 50 },  // 地板
      { x: 500, y: 400, w: 40, h: 350 },  // 中央高牆
      { x: 200, y: 450, w: 150, h: 30 }, // 左側高台 (需磁力彈射拿鑰匙)
      { x: 800, y: 450, w: 150, h: 30 }  // 右側高台
    ],
    spikes: [],
    buttons: [
      // 紅色按鈕只有紅色極性玩家可觸發，藍色按鈕只有藍色玩家可觸發
      { id: 'btn_red', x: 850, y: 740, w: 40, h: 10, color: '#ff3366', pressed: false, targetGateId: 'gate_barrier' },
      { id: 'btn_blue', x: 950, y: 740, w: 40, h: 10, color: '#33ccff', pressed: false, targetGateId: 'gate_barrier' }
    ],
    gates: [
      { id: 'gate_barrier', x: 1050, y: 650, w: 30, h: 100, color: '#ffcc00', isOpen: false }
    ],
    blocks: [],
    movingPlatforms: [],
    key: { x: 263, y: 400, w: 24, h: 24, collected: false },
    door: { x: 1120, y: 670, w: 50, h: 80 },
    spawn: { x: 80, y: 700 }
  },
  // LEVEL 5: 重量級分裂：倉鼠滾輪戰車 (Grow Button & Hamster Wheel)
  {
    platforms: [
      { x: 0, y: 750, w: 1200, h: 50 },  // 地板
      { x: 700, y: 450, w: 120, h: 30 }  // 高台，用於觸發解鎖門
    ],
    spikes: [],
    buttons: [
      // 特殊按鈕：踩下的人會變大 2.5 倍並變重
      { id: 'btn_grow', x: 250, y: 740, w: 50, h: 10, color: '#33ff66', pressed: false },
      // 高處解鎖門按鈕，只有大玩家騎在滾輪上跳躍才能碰到
      { id: 'btn_high', x: 740, y: 440, w: 40, h: 10, color: '#ffcc00', pressed: false, targetGateId: 'gate_wheel_barrier' }
    ],
    gates: [
      // 擋住滾輪和玩家前進的門
      { id: 'gate_wheel_barrier', x: 850, y: 510, w: 30, h: 240, color: '#ffcc00', isOpen: false }
    ],
    blocks: [
      // 巨大的倉鼠滾輪戰車，小玩家可以進去推，大玩家站在上面搭乘
      { id: 'block_wheel', x: 420, y: 630, w: 120, h: 120, vx: 0, vy: 0, weight: 3, isGrounded: false, isWheel: true }
    ],
    movingPlatforms: [],
    key: { x: 1000, y: 710, w: 24, h: 24, collected: false },
    door: { x: 1100, y: 670, w: 50, h: 80 },
    spawn: { x: 80, y: 700 }
  },
  // LEVEL 6: 間諜貓貓：不能說的秘密 (Spy Cat / Invisible Hazards)
  {
    platforms: [
      { x: 0, y: 750, w: 200, h: 50 },   // 起點地板
      { x: 1000, y: 750, w: 200, h: 50 },  // 終點地板
      { x: 250, y: 620, w: 120, h: 30 },  // 真平台 1
      { x: 420, y: 620, w: 120, h: 30, isFake: true },  // 假平台 2 (無碰撞，迷惑玩家)
      { x: 420, y: 500, w: 120, h: 30, isInvisiblePath: true },  // 隱形平台 2b (有碰撞，先知可引導隊友踩踏)
      { x: 590, y: 450, w: 120, h: 30 },  // 真平台 3
      { x: 760, y: 450, w: 120, h: 30, isFake: true },  // 假平台 4 (無碰撞)
      { x: 760, y: 560, w: 120, h: 30, isInvisiblePath: true },  // 隱形平台 4b (有碰撞)
      { x: 900, y: 650, w: 120, h: 30 }   // 真平台 5
    ],
    spikes: [
      { x: 200, y: 780, w: 800, h: 20 },  // 底部毒刺坑
      // 隱形電刺，非先知玩家看不到，觸摸即死
      { x: 320, y: 480, w: 30, h: 30, isInvisible: true },
      { x: 635, y: 320, w: 30, h: 30, isInvisible: true }
    ],
    buttons: [],
    gates: [],
    blocks: [],
    movingPlatforms: [],
    key: { x: 638, y: 380, w: 24, h: 24, collected: false },
    door: { x: 1100, y: 670, w: 50, h: 80 },
    spawn: { x: 80, y: 700 }
  }
];

// Room state store
const rooms = {};

// Helper: Generate random 4-letter uppercase code
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms[code]);
  return code;
}

// AABB collision detection helper
function rectIntersect(r1, r2) {
  return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y;
}

// Initialize level state for a room
function loadLevel(room, levelIndex) {
  const config = LEVELS[levelIndex];
  room.level = levelIndex;
  
  // Clone structures to avoid mutations of original configs
  room.platforms = JSON.parse(JSON.stringify(config.platforms));
  room.spikes = JSON.parse(JSON.stringify(config.spikes));
  room.buttons = JSON.parse(JSON.stringify(config.buttons));
  room.gates = JSON.parse(JSON.stringify(config.gates));
  room.key = JSON.parse(JSON.stringify(config.key));
  room.door = JSON.parse(JSON.stringify(config.door));
  room.spawn = JSON.parse(JSON.stringify(config.spawn));
  room.movingPlatforms = JSON.parse(JSON.stringify(config.movingPlatforms || []));
  
  // Set block weight dynamically based on player count
  const playerCount = Object.keys(room.players).length;
  room.blocks = JSON.parse(JSON.stringify(config.blocks)).map(b => {
    // Dynamic weight: e.g. at least 2, or 60% of players
    b.weight = Math.max(2, Math.floor(playerCount * 0.6));
    return b;
  });

  // Reset custom mechanics variables on room
  room.rhythmTimer = 0;
  room.rhythmBeat = 1;
  room.oracleId = null;
  room.jumpRhythmViolation = false;
  room.jumpCount = 0;
  room.targetCeilSpikeY = -450;

  // Get players array
  const players = Object.values(room.players);

  // Spawn players and reset default sizes/polarities
  players.forEach((player, idx) => {
    // Spread them out slightly around spawn point
    player.x = room.spawn.x + (idx * 20) % 60;
    player.y = room.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.w = 32;
    player.h = 32;
    player.scale = 1.0;
    player.weight = 1;
    player.isGrounded = false;
    player.isDead = false;
    player.standingOn = null;
    delete player.polarity;

    // Apply Level 4 Polarities (alternating red / blue)
    if (levelIndex === 3) {
      player.polarity = (idx % 2 === 0) ? 'red' : 'blue';
    }
  });

  // Level 6: Select random Oracle player
  if (levelIndex === 5 && players.length > 0) {
    const randomIdx = Math.floor(Math.random() * players.length);
    room.oracleId = players[randomIdx].id;
  }

  room.levelCleared = false;
  room.resetTimer = null;
  room.winTimer = null;
  room.doorCountdownStart = null;
}

// Start game physics loop for a room
function startPhysicsLoop(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.physicsInterval) return;

  const GRAVITY = 0.5;
  const PLAYER_SPEED = 4.5;
  const JUMP_FORCE = 11.5;
  const TERMINAL_VELOCITY = 14;

  room.physicsInterval = setInterval(() => {
    const activeRoom = rooms[roomCode];
    if (!activeRoom) {
      clearInterval(room.physicsInterval);
      return;
    }

    if (activeRoom.gameState !== 'PLAYING') return;

    // Rhythm Timer update for Level 3 (index 2)
    let cycle = 0;
    const players = Object.values(activeRoom.players).filter(p => !p.isDead);
    if (activeRoom.level === 2) {
      activeRoom.rhythmTimer = (activeRoom.rhythmTimer || 0) + 1;
      const beatDuration = 45; // 0.75s per beat
      cycle = Math.floor(activeRoom.rhythmTimer / beatDuration) % 20; // 0 to 19
      activeRoom.rhythmBeat = cycle + 1; // 1 to 20
      
      // Beat 20 is JUMP! (cycle === 19)
      if (cycle === 19) {
        players.forEach(p => {
          if (p.isGrounded || p.y + p.h >= 720) {
            p.isDead = true;
          }
        });
      }

      // Smoothly descend ceiling spikes in Level 3 based on total jumps
      const ceilSpike = activeRoom.spikes.find(s => s.id === 'ceil_spikes');
      if (ceilSpike) {
        const targetY = activeRoom.targetCeilSpikeY !== undefined ? activeRoom.targetCeilSpikeY : -450;
        ceilSpike.y += (targetY - ceilSpike.y) * 0.1;
      }
    }

    // 1. Update moving platforms
    activeRoom.movingPlatforms.forEach(plat => {
      // Linear path interpolation
      plat.progress += 0.01 * plat.speed * plat.dir;
      if (plat.progress >= 1) {
        plat.progress = 1;
        plat.dir = -1;
      } else if (plat.progress <= 0) {
        plat.progress = 0;
        plat.dir = 1;
      }
      
      const newX = plat.startX + (plat.endX - plat.startX) * plat.progress;
      const newY = plat.startY + (plat.endY - plat.startY) * plat.progress;
      plat.dx = newX - plat.x;
      plat.dy = newY - plat.y;
      plat.x = newX;
      plat.y = newY;
    });

    const blocks = activeRoom.blocks;

    // Store starting positions of players and blocks to compute exact dx/dy later for carriage (riding)
    players.forEach(p => {
      p.prevX = p.x;
      p.prevY = p.y;
      p.carriageX = 0;
      p.carriageY = 0;
    });
    blocks.forEach(b => {
      b.prevX = b.x;
      b.prevY = b.y;
    });

    // Apply gravity to players
    players.forEach(p => {
      p.vy += GRAVITY;
      if (p.vy > TERMINAL_VELOCITY) p.vy = TERMINAL_VELOCITY;
    });

    // Apply gravity to pushable blocks
    blocks.forEach(b => {
      b.vy += GRAVITY;
      if (b.vy > TERMINAL_VELOCITY) b.vy = TERMINAL_VELOCITY;
    });

    // Resolve block vertical gravity first
    blocks.forEach(b => {
      b.y += b.vy;
      b.isGrounded = false;
      
      // Collide with platforms
      activeRoom.platforms.forEach(plat => {
        if (plat.isFake) return; // Skip fake platforms in Level 6
        if (rectIntersect(b, plat)) {
          if (b.vy > 0) {
            b.y = plat.y - b.h;
            b.vy = 0;
            b.isGrounded = true;
          }
        }
      });

      // Collide with closed gates
      activeRoom.gates.forEach(gate => {
        if (!gate.isOpen && rectIntersect(b, gate)) {
          if (b.vy > 0) {
            b.y = gate.y - b.h;
            b.vy = 0;
            b.isGrounded = true;
          }
        }
      });
    });

    // Horizontal Movement
    // Calculate player intention and horizontal velocity
    players.forEach(p => {
      p.vx = 0;
      if (p.inputs.left) {
        p.vx = -PLAYER_SPEED;
      } else if (p.inputs.right) {
        p.vx = PLAYER_SPEED;
      }
    });

    // LEVEL 4: Magnetic Forces (Attraction / Repulsion)
    if (activeRoom.level === 3) {
      for (let i = 0; i < players.length; i++) {
        const p1 = players[i];
        if (!p1.polarity) continue;
        for (let j = i + 1; j < players.length; j++) {
          const p2 = players[j];
          if (!p2.polarity) continue;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;

          if (p1.polarity === p2.polarity) {
            // Same polarity: Repel (range 100)
            if (dist < 100) {
              const force = (100 - dist) * 0.15;
              p1.vx -= (dx / dist) * force;
              p1.vy -= (dy / dist) * force;
              p2.vx += (dx / dist) * force;
              p2.vy += (dy / dist) * force;
            }
          } else {
            // Different polarity: Attract (range 150)
            if (dist < 150) {
              const force = (150 - dist) * 0.06;
              p1.vx += (dx / dist) * force;
              p1.vy += (dy / dist) * force;
              p2.vx -= (dx / dist) * force;
              p2.vy -= (dy / dist) * force;
            }
          }
        }
      }
    }

    // LEVEL 5: Rope Chain Physics (Index 4)
    if (activeRoom.level === 4) {
      const alivePlayers = players.filter(p => !p.isDead);
      for (let i = 0; i < alivePlayers.length - 1; i++) {
        const p1 = alivePlayers[i];
        const p2 = alivePlayers[i + 1];
        
        // Calculate center points to support varying player scales (e.g. grown 2.5x player vs small 1.0x player)
        const p1CenterX = p1.x + p1.w / 2;
        const p1CenterY = p1.y + p1.h / 2;
        const p2CenterX = p2.x + p2.w / 2;
        const p2CenterY = p2.y + p2.h / 2;

        const dx = p2CenterX - p1CenterX;
        const dy = p2CenterY - p1CenterY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const restLength = 110; // Rest distance of rope segments
        
        if (dist > restLength) {
          // Non-linear progressive tension: scales up rapidly as rope gets stretched
          const tension = (dist - restLength) * 0.8 + Math.pow(dist - restLength, 1.8) * 0.15;
          
          const w1 = p1.weight || 1;
          const w2 = p2.weight || 1;
          
          // Determine pulling distribution factor based on grounded states (Grounded players act as anchors)
          let factor1 = 1 / w1;
          let factor2 = 1 / w2;
          
          if (p1.isGrounded && !p2.isGrounded) {
            factor1 = 0; // p1 stays anchored
            factor2 = 1.5 / w2; // p2 gets pulled harder
          } else if (p2.isGrounded && !p1.isGrounded) {
            factor1 = 1.5 / w1; // p1 gets pulled harder
            factor2 = 0; // p2 stays anchored
          }
          
          // Apply pulling offsets inversely proportional to player weights (dv = F / m)
          p1.vx += (dx / dist) * tension * factor1;
          p1.vy += (dy / dist) * tension * factor1;
          p2.vx -= (dx / dist) * tension * factor2;
          p2.vy -= (dy / dist) * tension * factor2;
        }
      }
    }

    // Determine blocks push intentions
    blocks.forEach(b => {
      b.vx = 0;
      // Find players pushing this block
      const pushersLeft = [];
      const pushersRight = [];

      players.forEach(p => {
        if (b.isWheel && p.w === 32) {
          // Hollow hamster wheel: small players push from the inside
          const isInside = p.x >= b.x && p.x + p.w <= b.x + b.w && p.y >= b.y && p.y + p.h <= b.y + b.h + 20;
          if (isInside) {
            if (p.inputs.right) pushersRight.push(p);
            if (p.inputs.left) pushersLeft.push(p);
          }
        } else {
          // Standard outside push
          const tempPlayerRight = { x: p.x + PLAYER_SPEED, y: p.y, w: p.w, h: p.h };
          const tempPlayerLeft = { x: p.x - PLAYER_SPEED, y: p.y, w: p.w, h: p.h };

          if (rectIntersect(tempPlayerRight, b) && p.inputs.right && p.x < b.x) {
            pushersRight.push(p);
          } else if (rectIntersect(tempPlayerLeft, b) && p.inputs.left && p.x > b.x) {
            pushersLeft.push(p);
          }
        }
      });

      b.pushersCount = Math.max(pushersLeft.length, pushersRight.length);
      const weightRight = pushersRight.reduce((sum, p) => sum + (p.weight || 1), 0);
      const weightLeft = pushersLeft.reduce((sum, p) => sum + (p.weight || 1), 0);

      if (weightRight >= b.weight) {
        b.vx = PLAYER_SPEED * 0.4; // Pushing block is slower
      } else if (weightLeft >= b.weight) {
        b.vx = -PLAYER_SPEED * 0.4;
      }
    });

    // Move pushable blocks horizontally and resolve collisions
    blocks.forEach(b => {
      if (b.vx !== 0) {
        b.x += b.vx;
        // Collision with platforms
        activeRoom.platforms.forEach(plat => {
          if (plat.isFake) return; // Skip fake platforms
          if (rectIntersect(b, plat)) {
            if (b.vx > 0) b.x = plat.x - b.w;
            if (b.vx < 0) b.x = plat.x + plat.w;
            b.vx = 0;
          }
        });
        // Collision with gates
        activeRoom.gates.forEach(gate => {
          if (!gate.isOpen && rectIntersect(b, gate)) {
            if (b.vx > 0) b.x = gate.x - b.w;
            if (b.vx < 0) b.x = gate.x + gate.w;
            b.vx = 0;
          }
        });
      }
    });

    // Move players horizontally and resolve environment/block collisions
    players.forEach(p => {
      p.x += p.vx;
      
      // Boundary checks
      if (p.x < 0) { p.x = 0; p.vx = 0; }
      if (p.x + p.w > 1200) { p.x = 1200 - p.w; p.vx = 0; }

      // Platform collisions
      activeRoom.platforms.forEach(plat => {
        if (plat.isFake) return; // Skip fake platforms
        if (rectIntersect(p, plat)) {
          if (p.vx > 0) p.x = plat.x - p.w;
          if (p.vx < 0) p.x = plat.x + plat.w;
          p.vx = 0;
        }
      });

      // Closed gate collisions
      activeRoom.gates.forEach(gate => {
        if (!gate.isOpen && rectIntersect(p, gate)) {
          if (p.vx > 0) p.x = gate.x - p.w;
          if (p.vx < 0) p.x = gate.x + gate.w;
          p.vx = 0;
        }
      });

      // Pushable block collisions (if not pushing with enough weight, act as solid wall)
      blocks.forEach(b => {
        if (b.isWheel && p.w === 32) return; // Hollow hamster wheel bypass
        if (rectIntersect(p, b)) {
          if (p.vx > 0 && p.x < b.x) {
            p.x = b.x - p.w;
            p.vx = 0;
          } else if (p.vx < 0 && p.x > b.x) {
            p.x = b.x + b.w;
            p.vx = 0;
          }
        }
      });
    });

    // Vertical Jumps
    players.forEach(p => {
      if (p.inputs.up && p.isGrounded) {
        // Level 3 Rhythm jump check
        if (activeRoom.level === 2 && cycle !== 9) {
          activeRoom.jumpRhythmViolation = true;
        }
        p.vy = -JUMP_FORCE;
        p.isGrounded = false;
        io.to(roomCode).emit('sfx', { type: 'jump', playerId: p.id });
      }
    });

    // Move players vertically and resolve environment/block collisions
    players.forEach(p => {
      p.y += p.vy;
      p.isGrounded = false;

      // Platform collisions
      activeRoom.platforms.forEach(plat => {
        if (plat.isFake) return; // Skip fake platforms
        if (rectIntersect(p, plat)) {
          if (p.vy > 0) { // Falling down
            p.y = plat.y - p.h;
            p.vy = 0;
            p.isGrounded = true;
          } else if (p.vy < 0) { // Jumping up
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      });

      // Gate collisions
      activeRoom.gates.forEach(gate => {
        if (!gate.isOpen && rectIntersect(p, gate)) {
          if (p.vy > 0) {
            p.y = gate.y - p.h;
            p.vy = 0;
            p.isGrounded = true;
          } else if (p.vy < 0) {
            p.y = gate.y + gate.h;
            p.vy = 0;
          }
        }
      });

      // Pushable blocks collisions
      blocks.forEach(b => {
        if (b.isWheel && p.w === 32) return; // Hollow hamster wheel bypass
        if (rectIntersect(p, b)) {
          if (p.vy > 0 && p.y + p.h - p.vy <= b.y) {
            p.y = b.y - p.h;
            p.vy = 0;
            p.isGrounded = true;
          } else if (p.vy < 0 && p.y - p.vy >= b.y + b.h) {
            p.y = b.y + b.h;
            p.vy = 0;
          }
        }
      });

      // Moving platforms collisions
      activeRoom.movingPlatforms.forEach(plat => {
        if (rectIntersect(p, plat)) {
          if (p.vy > 0 && p.y + p.h - p.vy <= plat.y + 5) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.isGrounded = true;
            // Carry vertical platform velocity directly during this phase
            if (plat.dy !== 0) {
              p.y += plat.dy;
            }
          } else if (p.vy < 0) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      });
    });

    // --- STACKING CARRIAGE (RIDING) SYSTEM ---
    // Compute displacements for players, blocks, and moving platforms
    blocks.forEach(b => {
      b.dx = b.x - b.prevX;
      b.dy = b.y - b.prevY;
    });
    players.forEach(p => {
      p.dx = p.x - p.prevX;
      p.dy = p.y - p.prevY;
    });

    // Propagate stacked carriage displacement in 4 passes
    for (let pass = 0; pass < 4; pass++) {
      players.forEach(p => {
        if (p.standingOn) {
          if (p.standingOn.startsWith('player_')) {
            const baseId = p.standingOn.split('_')[1];
            const bp = activeRoom.players[baseId];
            if (bp && !bp.isDead) {
              // Ride base player: inherit their horizontal + vertical movement
              p.carriageX = bp.dx + bp.carriageX;
              p.carriageY = bp.dy + bp.carriageY;
            }
          } else if (p.standingOn.startsWith('block_')) {
            const blockId = p.standingOn.split('_')[1];
            const block = blocks.find(b => b.id === blockId);
            if (block) {
              p.carriageX = block.dx;
              p.carriageY = block.dy;
            }
          } else if (p.standingOn.startsWith('plat_')) {
            const platId = p.standingOn.split('_')[1];
            const plat = activeRoom.movingPlatforms.find(pl => pl.id === platId);
            if (plat) {
              p.carriageX = plat.dx;
              p.carriageY = plat.dy;
            }
          }
        }
      });
    }

    // Apply carriage translation & resolve collisions to avoid clipping into platforms/gates
    players.forEach(p => {
      if (p.carriageX !== 0 || p.carriageY !== 0) {
        // If player has left/right input, we let them walk off, so carriageX is ignored.
        // If player is jumping (vy < 0), they are actively jumping off, so carriageY is ignored.
        const cx = (p.inputs.left || p.inputs.right) ? 0 : p.carriageX;
        const cy = p.inputs.up ? 0 : p.carriageY;

        p.x += cx;
        p.y += cy;

        // Resolve environment collisions after carriage
        activeRoom.platforms.forEach(plat => {
          if (plat.isFake) return; // Skip fake platforms
          if (rectIntersect(p, plat)) {
            if (cx > 0) p.x = plat.x - p.w;
            if (cx < 0) p.x = plat.x + plat.w;
            if (cy > 0) { p.y = plat.y - p.h; p.vy = 0; p.isGrounded = true; }
            if (cy < 0) { p.y = plat.y + plat.h; p.vy = 0; }
          }
        });
        activeRoom.gates.forEach(gate => {
          if (!gate.isOpen && rectIntersect(p, gate)) {
            if (cx > 0) p.x = gate.x - p.w;
            if (cx < 0) p.x = gate.x + gate.w;
            if (cy > 0) { p.y = gate.y - p.h; p.vy = 0; p.isGrounded = true; }
            if (cy < 0) { p.y = gate.y + gate.h; p.vy = 0; }
          }
        });
      }
    });

    // --- STACKING DETECTION PASS ---
    // Detect new standing relations for the next frame
    players.forEach(p => {
      p.standingOn = null;
    });

    const STACK_PASSES = Math.min(8, Math.max(4, players.length));
    for (let pass = 0; pass < STACK_PASSES; pass++) {
      players.forEach(p1 => {
        players.forEach(p2 => {
          if (p1.id === p2.id) return;
          if (rectIntersect(p1, p2)) {
            // p1 lands on p2
            if (p1.vy >= 0 && p1.y + p1.h - p1.vy <= p2.y + 6) {
              p1.y = p2.y - p1.h;
              p1.vy = 0;
              p1.isGrounded = true;
              p1.standingOn = `player_${p2.id}`;
            }
          }
        });

        // Detect standing on blocks
        blocks.forEach(b => {
          if (b.isWheel && p1.w === 32) return; // Skip hollow wheel standing for small players
          if (rectIntersect(p1, b)) {
            if (p1.vy >= 0 && p1.y + p1.h - p1.vy <= b.y + 6) {
              p1.y = b.y - p1.h;
              p1.vy = 0;
              p1.isGrounded = true;
              p1.standingOn = `block_${b.id}`;
            }
          }
        });

        // Detect standing on moving platforms
        activeRoom.movingPlatforms.forEach(plat => {
          if (rectIntersect(p1, plat)) {
            if (p1.vy >= 0 && p1.y + p1.h - p1.vy <= plat.y + 6) {
              p1.y = plat.y - p1.h;
              p1.vy = 0;
              p1.isGrounded = true;
              p1.standingOn = `plat_${plat.id}`;
            }
          }
        });
      });
    }

    // 3. Trigger Intersections
    // Key pickup
    if (!activeRoom.key.collected) {
      players.forEach(p => {
        if (rectIntersect(p, activeRoom.key)) {
          activeRoom.key.collected = true;
          io.to(roomCode).emit('sfx', { type: 'key' });
        }
      });
    }

    // Check button states
    activeRoom.buttons.forEach(btn => {
      let isPressedNow = false;
      // Pressed if any player stands on it
      players.forEach(p => {
        const feetBox = { x: p.x, y: p.y + p.h - 5, w: p.w, h: 8 };
        if (rectIntersect(feetBox, btn)) {
          // Level 4 Polarized buttons check
          if (activeRoom.level === 3) {
            if (btn.id === 'btn_red' && p.polarity === 'red') isPressedNow = true;
            if (btn.id === 'btn_blue' && p.polarity === 'blue') isPressedNow = true;
          } else {
            isPressedNow = true;
          }

          // Level 5 Grow Button check
          if (btn.id === 'btn_grow') {
            if (p.w !== 80) {
              p.w = 80;
              p.h = 80;
              p.scale = 2.5;
              p.weight = 3;
              p.y -= 48; // Shift up to avoid clipping
            }
          }
        }
      });
      // Pressed if any block stands on it
      blocks.forEach(b => {
        const blockBottomBox = { x: b.x, y: b.y + b.h - 5, w: b.w, h: 8 };
        if (rectIntersect(blockBottomBox, btn)) {
          isPressedNow = true;
        }
      });

      if (isPressedNow !== btn.pressed) {
        btn.pressed = isPressedNow;
        io.to(roomCode).emit('sfx', { type: 'button', pressed: btn.pressed });
      }
    });

    // Update all gates based on button states (OR logic: opens if ANY targeting button is pressed)
    activeRoom.gates.forEach(gate => {
      const targetingButtons = activeRoom.buttons.filter(btn => btn.targetGateId === gate.id);
      if (targetingButtons.length > 0) {
        gate.isOpen = targetingButtons.some(btn => btn.pressed);
      }
    });

    // Check Hazards (Spikes & Offscreen Death)
    players.forEach(p => {
      // Spike collision
      activeRoom.spikes.forEach(spike => {
        if (rectIntersect(p, spike)) {
          p.isDead = true;
        }
      });

      // Offscreen falling
      if (p.y > 800) {
        p.isDead = true;
      }
    });

    // Level 2: Explode if teammates are too far apart horizontally
    if (activeRoom.level === 1 && players.length >= 2) {
      players.forEach(p1 => {
        let minHorizDist = Infinity;
        players.forEach(p2 => {
          if (p1.id === p2.id) return;
          const dx = Math.abs(p1.x - p2.x);
          if (dx < minHorizDist) minHorizDist = dx;
        });
        if (minHorizDist > 90) {
          p1.isDead = true;
        }
      });
    }

    // Check if anyone died
    const deadPlayers = Object.values(activeRoom.players).filter(p => p.isDead);
    if (deadPlayers.length > 0 && !activeRoom.resetTimer && !activeRoom.levelCleared) {
      io.to(roomCode).emit('sfx', { type: 'death' });
      io.to(roomCode).emit('screen_shake');
      
      // Start a 1.2 second level reset delay
      activeRoom.resetTimer = setTimeout(() => {
        if (rooms[roomCode]) {
          loadLevel(rooms[roomCode], activeRoom.level);
        }
      }, 1200);
    }

    // Exit Door Victory Conditions
    if (activeRoom.key.collected && !activeRoom.levelCleared && deadPlayers.length === 0) {
      const doorZone = { ...activeRoom.door, x: activeRoom.door.x + 10, w: activeRoom.door.w - 20 }; // Narrower entrance
      const anyPlayerAtDoor = players.some(p => rectIntersect(p, doorZone));
      const allPlayersAtDoor = players.length > 0 && players.every(p => rectIntersect(p, doorZone));

      if (anyPlayerAtDoor) {
        if (!activeRoom.doorCountdownStart) {
          activeRoom.doorCountdownStart = Date.now();
        }

        const elapsed = Date.now() - activeRoom.doorCountdownStart;
        if (allPlayersAtDoor) {
          activeRoom.levelCleared = true;
          activeRoom.doorCountdownStart = null;
          io.to(roomCode).emit('sfx', { type: 'win' });
          
          // Hold for 2 seconds then proceed to next level or loop
          activeRoom.winTimer = setTimeout(() => {
            const currentRoom = rooms[roomCode];
            if (currentRoom) {
              const nextLevel = currentRoom.level + 1;
              if (nextLevel < LEVELS.length) {
                loadLevel(currentRoom, nextLevel);
              } else {
                // Loop back to level 1 or win game screen
                loadLevel(currentRoom, 0);
              }
            }
          }, 2000);
        } else if (elapsed >= 3000) {
          // Time's up! Kill all players
          players.forEach(p => {
            p.isDead = true;
          });
          activeRoom.doorCountdownStart = null;
          io.to(roomCode).emit('sfx', { type: 'death' });
          io.to(roomCode).emit('screen_shake');
          
          activeRoom.resetTimer = setTimeout(() => {
            if (rooms[roomCode]) {
              loadLevel(rooms[roomCode], activeRoom.level);
            }
          }, 1200);
        }
      } else {
        // Reset countdown if everyone steps out of the door zone
        activeRoom.doorCountdownStart = null;
      }
    } else {
      activeRoom.doorCountdownStart = null;
    }

    // Broadcast update
    const statePayload = {
      level: activeRoom.level,
      levelCleared: activeRoom.levelCleared,
      rhythmBeat: activeRoom.rhythmBeat || 1,
      oracleId: activeRoom.oracleId || null,
      doorCountdown: activeRoom.doorCountdownStart
        ? Math.max(0, 3 - (Date.now() - activeRoom.doorCountdownStart) / 1000)
        : null,
      players: Object.values(activeRoom.players).map(p => ({
        id: p.id,
        name: p.name,
        color: p.color,
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        isGrounded: p.isGrounded,
        isDead: p.isDead,
        isReady: p.isReady,
        scale: p.scale || 1.0,
        polarity: p.polarity || null
      })),
      blocks: activeRoom.blocks.map(b => ({
        id: b.id,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        vx: b.vx,
        vy: b.vy,
        weight: b.weight,
        pushersCount: b.pushersCount || 0,
        isWheel: b.isWheel || false
      })),
      platforms: activeRoom.platforms,
      spikes: activeRoom.spikes,
      buttons: activeRoom.buttons,
      gates: activeRoom.gates,
      key: activeRoom.key,
      door: activeRoom.door,
      movingPlatforms: activeRoom.movingPlatforms
    };

    io.to(roomCode).emit('state_update', statePayload);
  }, 1000 / 60); // 60 FPS update
}

// Websocket Events
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Create room
  socket.on('create_room', (data, callback) => {
    const code = generateRoomCode();
    rooms[code] = {
      code: code,
      players: {},
      gameState: 'LOBBY',
      level: 0,
      platforms: [],
      spikes: [],
      buttons: [],
      gates: [],
      blocks: [],
      movingPlatforms: [],
      key: { x: 0, y: 0, w: 24, h: 24, collected: false },
      door: { x: 0, y: 0, w: 50, h: 80 },
      spawn: { x: 0, y: 0 },
      levelCleared: false,
      physicsInterval: null
    };

    console.log(`Room created: ${code}`);
    callback({ success: true, roomCode: code });
  });

  // Join Room
  socket.on('join_room', (data, callback) => {
    const { roomCode, name } = data;
    const room = rooms[roomCode];

    if (!room) {
      return callback({ success: false, message: '找不到此房間代碼！' });
    }

    if (room.gameState !== 'LOBBY') {
      return callback({ success: false, message: '遊戲已經開始了！' });
    }

    const playerCount = Object.keys(room.players).length;
    if (playerCount >= 8) {
      return callback({ success: false, message: '房間已滿（最多8人）！' });
    }

    // Assign color
    const color = PLAYER_COLORS[playerCount];

    // Create player entity
    room.players[socket.id] = {
      id: socket.id,
      name: name || `玩家 ${playerCount + 1}`,
      color: color,
      x: 100,
      y: 700,
      vx: 0,
      vy: 0,
      w: 32,
      h: 32,
      inputs: { left: false, right: false, up: false },
      isGrounded: false,
      isDead: false,
      standingOn: null,
      isReady: false
    };

    socket.join(roomCode);
    console.log(`User ${socket.id} joined room ${roomCode}`);

    // Update roster to all in room
    io.to(roomCode).emit('room_roster', {
      players: Object.values(room.players),
      gameState: room.gameState
    });

    callback({ success: true, color: color, playerList: Object.values(room.players) });
  });

  // Ready state toggle
  socket.on('toggle_ready', (data) => {
    const { roomCode } = data;
    const room = rooms[roomCode];
    if (room && room.players[socket.id]) {
      room.players[socket.id].isReady = !room.players[socket.id].isReady;
      
      io.to(roomCode).emit('room_roster', {
        players: Object.values(room.players),
        gameState: room.gameState
      });
    }
  });

  // Start game (only creator or anyone if lobby, let's allow anyone or first player to start)
  socket.on('start_game', (data, callback) => {
    const { roomCode, startLevel } = data;
    const room = rooms[roomCode];
    if (!room) return callback({ success: false, message: '房間不存在' });

    const playerList = Object.values(room.players);
    if (playerList.length < 2) {
      return callback({ success: false, message: '最少需要 2 人才能開始遊戲！' });
    }

    const allReady = playerList.every(p => p.isReady);
    if (!allReady) {
      return callback({ success: false, message: '有玩家尚未準備就緒！' });
    }

    room.gameState = 'PLAYING';
    const levelIndex = (startLevel !== undefined && startLevel >= 0 && startLevel < LEVELS.length) ? startLevel : 0;
    loadLevel(room, levelIndex); // Load requested start level
    startPhysicsLoop(roomCode);

    io.to(roomCode).emit('game_started');
    callback({ success: true });
  });

  // Client inputs
  socket.on('player_input', (data) => {
    const { roomCode, inputs } = data;
    const room = rooms[roomCode];
    if (room && room.players[socket.id] && room.gameState === 'PLAYING') {
      if (room.level === 5 && socket.id === room.oracleId) {
        // Delay inputs by 200ms for Oracle in Level 6 (improved playability)
        setTimeout(() => {
          if (rooms[roomCode] && rooms[roomCode].players[socket.id] && rooms[roomCode].gameState === 'PLAYING' && rooms[roomCode].level === 5) {
            rooms[roomCode].players[socket.id].inputs = inputs;
          }
        }, 200);
      } else {
        room.players[socket.id].inputs = inputs;
      }
    }
  });

  // Toggle polarity for Level 4
  socket.on('toggle_polarity', (data) => {
    const { roomCode } = data;
    const room = rooms[roomCode];
    if (room && room.players[socket.id] && room.gameState === 'PLAYING') {
      if (room.level === 3) {
        const player = room.players[socket.id];
        player.polarity = (player.polarity === 'red') ? 'blue' : 'red';
      }
    }
  });

  // Disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    
    // Find room the user was in
    for (const code in rooms) {
      const room = rooms[code];
      if (room.players[socket.id]) {
        delete room.players[socket.id];
        
        const remainingPlayers = Object.keys(room.players).length;
        if (remainingPlayers === 0) {
          // Clear physics interval and delete room if empty
          if (room.physicsInterval) clearInterval(room.physicsInterval);
          if (room.resetTimer) clearTimeout(room.resetTimer);
          if (room.winTimer) clearTimeout(room.winTimer);
          delete rooms[code];
          console.log(`Deleted empty room ${code}`);
        } else {
          // Update remaining player colors to keep them in order, if desired, or just notify remaining
          io.to(code).emit('room_roster', {
            players: Object.values(room.players),
            gameState: room.gameState
          });

          // If playing, check exit condition again in case they were blockaded or someone holding a button left
          if (room.gameState === 'PLAYING') {
            // Re-evaluate pushable blocks weights for new player count
            room.blocks.forEach(b => {
              b.weight = Math.max(2, Math.floor(remainingPlayers * 0.6));
            });
          }
        }
        break;
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
