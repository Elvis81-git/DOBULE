// Pico Park Online Coop - Frontend Game Engine

// 1. Audio Synth Class
class SoundSynth {
  constructor() {
    this.ctx = null;
  }
  
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch(e) {
      console.warn("Web Audio API is not supported in this browser");
    }
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playJump() {
    this.resume();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(580, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playKey() {
    this.resume();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    const playNote = (freq, delay, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      
      gain.gain.setValueAtTime(0.1, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.005, now + delay + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + delay);
      osc.stop(now + delay + duration);
    };
    
    playNote(523.25, 0, 0.08); // C5
    playNote(659.25, 0.06, 0.08); // E5
    playNote(783.99, 0.12, 0.1); // G5
    playNote(1046.50, 0.18, 0.18); // C6
  }

  playButton(pressed) {
    this.resume();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    const startFreq = pressed ? 200 : 260;
    const endFreq = pressed ? 300 : 130;
    const duration = 0.06;
    
    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
    
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playWin() {
    this.resume();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const playNote = (freq, delay, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.1, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.005, now + delay + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration);
    };
    
    // Celebratory C Major scale arpeggio
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, i) => {
      playNote(freq, i * 0.1, 0.2);
    });
  }

  playDeath() {
    this.resume();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = 0.35;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(50, now + duration);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + duration);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(now + duration);
    
    // Add quick noise burst for collision crunch
    try {
      const bufferSize = this.ctx.sampleRate * 0.2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.005, now + 0.2);
      
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(450, now);
      
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      
      noise.start(now);
      noise.stop(now + 0.2);
    } catch(e) {
      console.warn("Synth noise playback failed", e);
    }
  }
}

// Particle Class
class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.15; // Gravity
    this.life--;
  }
  
  draw(ctx) {
    const alpha = this.life / this.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 6;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// 2. Global State Declarations
const socket = io({
  transports: ['websocket']
});

const synth = new SoundSynth();

let nickname = '';
let currentRoomCode = '';
let myId = '';
let currentState = null;

// Drawing & Interpolation Cache
const localPlayerData = {};
const localBlockData = {};
let particles = [];
let screenShakeFrames = 0;
const SHAKE_INTENSITY = 6;

// Key Inputs Tracker
const keysPressed = {
  left: false,
  right: false,
  up: false
};

// UI Elements
const screenLanding = document.getElementById('screen-landing');
const screenLobby = document.getElementById('screen-lobby');
const screenGame = document.getElementById('screen-game');
const toastEl = document.getElementById('toast');

const inputNickname = document.getElementById('input-nickname');
const inputRoomCode = document.getElementById('input-roomcode');
const btnCreate = document.getElementById('btn-create');
const btnJoin = document.getElementById('btn-join');

const lobbyCodeDisplay = document.getElementById('lobby-code-display');
const lobbyRoster = document.getElementById('lobby-roster');
const playerCountDisplay = document.getElementById('player-count-display');
const btnReady = document.getElementById('btn-ready');
const btnStart = document.getElementById('btn-start');
const btnLeaveLobby = document.getElementById('btn-leave-lobby');

const gameRoomCode = document.getElementById('game-room-code');
const gameLevelDisplay = document.getElementById('game-level-display');
const gamePlayersCount = document.getElementById('game-players-count');
const gameKeyStatus = document.getElementById('game-key-status');
const btnLeaveGame = document.getElementById('btn-leave-game');
const btnPolarity = document.getElementById('btn-polarity');
const gameOverlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 3. Socket Event Handlers

// Lobby roster updates
socket.on('room_roster', (data) => {
  const { players, gameState } = data;
  
  if (gameState === 'LOBBY') {
    switchScreen('lobby');
    
    // Clear list
    lobbyRoster.innerHTML = '';
    playerCountDisplay.textContent = players.length;
    
    let allReady = players.length >= 2;
    
    players.forEach(p => {
      // Find self
      if (p.id === socket.id) {
        btnReady.textContent = p.isReady ? '取消準備' : '準備就緒';
        btnReady.className = p.isReady ? 'btn btn-secondary' : 'btn btn-success';
      }
      if (!p.isReady) {
        allReady = false;
      }
      
      const item = document.createElement('div');
      item.className = `roster-item ${p.isReady ? 'ready' : ''}`;
      item.innerHTML = `
        <div class="color-dot" style="background-color: ${p.color}; box-shadow: 0 0 10px ${p.color}80;"></div>
        <div class="player-name">${escapeHTML(p.name)}</div>
        <div class="ready-badge">${p.isReady ? 'READY' : 'WAITING'}</div>
      `;
      lobbyRoster.appendChild(item);
    });

    const readyCount = players.filter(p => p.isReady).length;
    btnStart.textContent = `開始遊戲 (${readyCount}/${players.length} 已準備)`;
    btnStart.disabled = !allReady;
  } else {
    // If playing, update players count HUD
    gamePlayersCount.textContent = `${players.length}/8`;
  }
});

// Game Started trigger
socket.on('game_started', () => {
  switchScreen('game');
  synth.resume();
});

// Broadcasted game state update
socket.on('state_update', (state) => {
  currentState = state;
  
  if (btnPolarity) {
    btnPolarity.style.display = (state.level === 3) ? 'block' : 'none';
  }
  const btnMobilePolarity = document.getElementById('btn-mobile-polarity');
  if (btnMobilePolarity) {
    btnMobilePolarity.style.display = (state.level === 3) ? 'flex' : 'none';
  }
  
  // Sync HUD
  gameRoomCode.textContent = currentRoomCode;
  gameLevelDisplay.textContent = `關卡 ${state.level + 1}`;
  gamePlayersCount.textContent = `${state.players.length}/8`;
  
  if (state.key.collected) {
    gameKeyStatus.textContent = '🔑 鑰匙已收集，快到終點門！';
    gameKeyStatus.className = 'key-indicator collected';
  } else {
    gameKeyStatus.textContent = '🔒 需要收集黃金鑰匙';
    gameKeyStatus.className = 'key-indicator';
  }

  // Update Game Screen Overlay for victory or reset
  const deadPlayers = state.players.filter(p => p.isDead);
  if (state.levelCleared) {
    gameOverlay.className = 'game-overlay-screen active';
    overlayTitle.textContent = '關卡突破！';
    overlayTitle.style.color = 'var(--neon-green)';
    overlayTitle.style.textShadow = 'var(--shadow-neon-green)';
    overlaySubtitle.textContent = '合作愉快，準備進入下一關...';
  } else if (deadPlayers.length > 0) {
    gameOverlay.className = 'game-overlay-screen active death-overlay';
    overlayTitle.textContent = '挑戰失敗！';
    overlayTitle.style.color = 'var(--neon-pink)';
    overlayTitle.style.textShadow = 'var(--shadow-neon-pink)';
    overlaySubtitle.textContent = `${deadPlayers[0].name} 陣亡，關卡即將重置...`;
  } else {
    gameOverlay.className = 'game-overlay-screen';
  }

  // Manage particles & squash triggers
  state.players.forEach(p => {
    if (!localPlayerData[p.id]) {
      localPlayerData[p.id] = {
        drawX: p.x,
        drawY: p.y,
        squashX: 1,
        squashY: 1,
        wasGrounded: p.isGrounded,
        isDead: p.isDead
      };
    }
    
    const lp = localPlayerData[p.id];
    
    // Landing visual effect
    if (p.isGrounded && !lp.wasGrounded) {
      lp.squashX = 1.25;
      lp.squashY = 0.75;
      createDustParticles(p.x + 16, p.y + 32, p.color, 8);
    }
    
    // Death visual effect
    if (p.isDead && !lp.isDead) {
      createDeathExplosion(p.x + 16, p.y + 16, p.color);
    }

    lp.wasGrounded = p.isGrounded;
    lp.isDead = p.isDead;
    
    // Store targets for interpolation
    lp.targetX = p.x;
    lp.targetY = p.y;
    lp.vx = p.vx;
    lp.vy = p.vy;
  });

  // Manage block position cache
  state.blocks.forEach(b => {
    if (!localBlockData[b.id]) {
      localBlockData[b.id] = {
        drawX: b.x,
        drawY: b.y
      };
    }
    const lb = localBlockData[b.id];
    lb.targetX = b.x;
    lb.targetY = b.y;
  });
});

// Trigger Synthesized Sound effects
socket.on('sfx', (data) => {
  const { type, pressed } = data;
  if (type === 'jump') {
    synth.playJump();
  } else if (type === 'key') {
    synth.playKey();
  } else if (type === 'button') {
    synth.playButton(pressed);
  } else if (type === 'win') {
    synth.playWin();
  } else if (type === 'death') {
    synth.playDeath();
  }
});

// Trigger Screen Shake on death
socket.on('screen_shake', () => {
  screenShakeFrames = 15;
});


// 4. Input & User Interface Bindings

function showToast(message, isSuccess = false) {
  toastEl.textContent = message;
  toastEl.className = isSuccess ? 'toast active success' : 'toast active';
  setTimeout(() => {
    toastEl.className = 'toast';
  }, 3000);
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function switchScreen(screenName) {
  screenLanding.classList.remove('active');
  screenLobby.classList.remove('active');
  screenGame.classList.remove('active');
  
  if (screenName === 'landing') {
    screenLanding.classList.add('active');
  } else if (screenName === 'lobby') {
    screenLobby.classList.add('active');
  } else if (screenName === 'game') {
    screenGame.classList.add('active');
  }
}

// Button - Create Room
btnCreate.addEventListener('click', () => {
  nickname = inputNickname.value.trim();
  if (!nickname) {
    showToast('請先輸入玩家暱稱！');
    return;
  }
  synth.resume();

  socket.emit('create_room', {}, (res) => {
    if (res.success) {
      currentRoomCode = res.roomCode;
      lobbyCodeDisplay.textContent = currentRoomCode;
      
      // Join as room owner
      socket.emit('join_room', { roomCode: currentRoomCode, name: nickname }, (joinRes) => {
        if (joinRes.success) {
          switchScreen('lobby');
        } else {
          showToast(joinRes.message);
        }
      });
    }
  });
});

// Button - Join Room
btnJoin.addEventListener('click', () => {
  nickname = inputNickname.value.trim();
  const roomCode = inputRoomCode.value.trim().toUpperCase();
  
  if (!nickname) {
    showToast('請先輸入玩家暱稱！');
    return;
  }
  if (roomCode.length !== 4) {
    showToast('請輸入 4 位數的房間代碼！');
    return;
  }
  synth.resume();

  socket.emit('join_room', { roomCode, name: nickname }, (res) => {
    if (res.success) {
      currentRoomCode = roomCode;
      lobbyCodeDisplay.textContent = currentRoomCode;
      switchScreen('lobby');
    } else {
      showToast(res.message);
    }
  });
});

// Button - Ready
btnReady.addEventListener('click', () => {
  socket.emit('toggle_ready', { roomCode: currentRoomCode });
});

// Button - Start Game
btnStart.addEventListener('click', () => {
  const levelSelect = document.getElementById('select-level');
  const startLevel = levelSelect ? parseInt(levelSelect.value) : 0;
  socket.emit('start_game', { roomCode: currentRoomCode, startLevel }, (res) => {
    if (!res.success) {
      showToast(res.message);
    }
  });
});

// Leave buttons
function leaveRoom() {
  location.reload(); // Simple reload completely cleans up socket and resetting state
}
btnLeaveLobby.addEventListener('click', leaveRoom);
btnLeaveGame.addEventListener('click', leaveRoom);

// Keyboard controls
const keyMap = {
  'KeyA': 'left', 'ArrowLeft': 'left',
  'KeyD': 'right', 'ArrowRight': 'right',
  'KeyW': 'up', 'ArrowUp': 'up', 'Space': 'up'
};

function handleKeyEvent(e, isDown) {
  const mappedInput = keyMap[e.code];
  if (mappedInput && currentState) {
    e.preventDefault(); // Stop page scrolling
    
    const wasPressed = keysPressed[mappedInput];
    keysPressed[mappedInput] = isDown;
    
    // Only send updates to server if input state actually changes to avoid overhead
    if (wasPressed !== isDown) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  }
}

if (btnPolarity) {
  btnPolarity.addEventListener('click', () => {
    if (currentState && currentState.level === 3) {
      socket.emit('toggle_polarity', { roomCode: currentRoomCode });
    }
  });
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyQ' && !e.repeat && currentState && currentState.level === 3) {
    socket.emit('toggle_polarity', { roomCode: currentRoomCode });
  }
  handleKeyEvent(e, true);
});
window.addEventListener('keyup', (e) => handleKeyEvent(e, false));

// Reset inputs when tab changes focus to prevent endless movement glitches
window.addEventListener('blur', () => {
  keysPressed.left = false;
  keysPressed.right = false;
  keysPressed.up = false;
  socket.emit('player_input', {
    roomCode: currentRoomCode,
    inputs: keysPressed
  });
});

// 5. Particles generation functions

function createDustParticles(x, y, color, count = 6) {
  for (let i = 0; i < count; i++) {
    const size = Math.random() * 3 + 2;
    const vx = (Math.random() - 0.5) * 3;
    const vy = -Math.random() * 2 - 0.5; // fly upwards slightly
    const life = Math.random() * 20 + 15;
    particles.push(new Particle(x, y, vx, vy, color, size, life));
  }
}

function createDeathExplosion(x, y, color) {
  for (let i = 0; i < 30; i++) {
    const size = Math.random() * 4 + 3;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 6 + 2;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - 1.5; // explosion with slight lift
    const life = Math.random() * 35 + 25;
    particles.push(new Particle(x, y, vx, vy, color, size, life));
  }
}


// 6. Game Rendering Loop (Canvas)

function draw() {
  requestAnimationFrame(draw);
  
  if (!currentState || screenGame.className !== 'screen active') return;

  // Clear Canvas
  ctx.save();
  
  // Apply Screen Shake if frames left
  if (screenShakeFrames > 0) {
    const dx = (Math.random() - 0.5) * SHAKE_INTENSITY;
    const dy = (Math.random() - 0.5) * SHAKE_INTENSITY;
    ctx.translate(dx, dy);
    screenShakeFrames--;
  }

  // Draw Dark Cyberpunk Grid Background
  ctx.fillStyle = '#0f111a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 0; x < canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Draw Rhythm Beat HUD & Floor Laser for Level 3 (index 2)
  if (currentState.level === 2) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const beat = currentState.rhythmBeat || 1;
    let text = '';
    let color = '';
    
    if (beat === 20) {
      text = 'JUMP!';
      color = '#33ff66';
    } else {
      text = (20 - beat).toString();
      color = '#ffcc00';
    }

    ctx.font = 'bold 80px Outfit';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillText(text, canvas.width / 2, 200);
    
    // Horizontal floor laser sweep zone
    ctx.shadowBlur = 0;
    ctx.strokeStyle = beat === 20 ? 'rgba(255, 44, 85, 0.85)' : 'rgba(255, 44, 85, 0.15)';
    ctx.lineWidth = beat === 20 ? 4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(canvas.width, 720);
    ctx.stroke();
    
    ctx.restore();
  }

  // 3-second victory countdown timer HUD
  if (currentState.doorCountdown !== undefined && currentState.doorCountdown !== null) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 36px Outfit, Noto Sans TC';
    ctx.fillStyle = '#ff3366';
    ctx.shadowColor = '#ff3366';
    ctx.shadowBlur = 15;
    ctx.fillText(`🚪 所有人快進門！ 倒數 ${currentState.doorCountdown.toFixed(2)}s`, canvas.width / 2, 70);
    ctx.restore();
  }

  // 1. Draw Buttons
  currentState.buttons.forEach(btn => {
    ctx.fillStyle = btn.color;
    ctx.shadowBlur = btn.pressed ? 5 : 12;
    ctx.shadowColor = btn.color;
    
    // Draw button base
    ctx.fillRect(btn.x, btn.pressed ? btn.y + 4 : btn.y, btn.w, btn.pressed ? btn.h - 4 : btn.h);
    
    // Outline
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(btn.x, btn.pressed ? btn.y + 4 : btn.y, btn.w, btn.pressed ? btn.h - 4 : btn.h);
    
    // Pressed state light indicators
    if (btn.pressed) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(btn.x + btn.w / 2 - 4, btn.y + btn.h - 3, 8, 3);
    }
  });
  ctx.shadowBlur = 0; // reset shadow

  // 2. Draw Gates
  currentState.gates.forEach(gate => {
    if (gate.isOpen) {
      // Draw faint matching light rails where the gate was
      ctx.strokeStyle = `${gate.color}22`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
      ctx.setLineDash([]);
      return;
    }
    
    ctx.fillStyle = `${gate.color}66`;
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    
    ctx.strokeStyle = gate.color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 8;
    ctx.shadowColor = gate.color;
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
    ctx.shadowBlur = 0;
    
    // Draw metal grating stripes inside gate
    ctx.strokeStyle = `${gate.color}cc`;
    ctx.lineWidth = 2;
    for (let offset = 10; offset < gate.h; offset += 15) {
      ctx.beginPath();
      ctx.moveTo(gate.x, gate.y + offset);
      ctx.lineTo(gate.x + gate.w, gate.y + offset + 5);
      ctx.stroke();
    }
  });

  // 3. Draw Moving Platforms
  currentState.movingPlatforms.forEach(plat => {
    ctx.fillStyle = '#222533';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    
    // Glowing borders
    ctx.strokeStyle = 'var(--neon-blue)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'var(--neon-blue)';
    ctx.shadowBlur = 6;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    ctx.shadowBlur = 0;
    
    // Hazard diagonal stripes details
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = 0.15;
    ctx.lineWidth = 3;
    for (let offset = 0; offset < plat.w; offset += 20) {
      ctx.beginPath();
      ctx.moveTo(plat.x + offset, plat.y);
      ctx.lineTo(plat.x + offset + 10, plat.y + plat.h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  });

  // 4. Draw Platforms
  currentState.platforms.forEach(plat => {
    const isOracle = currentState.oracleId && currentState.oracleId === socket.id;
    if (plat.isFake) {
      if (isOracle) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 44, 85, 0.15)';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#ff2c55';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#ff2c55';
        ctx.font = 'bold 11px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('FAKE', plat.x + plat.w / 2, plat.y + plat.h / 2 + 4);
        ctx.restore();
      } else {
        ctx.fillStyle = '#141624';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#2a2f4a';
        ctx.lineWidth = 1;
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      }
      return;
    }

    if (plat.isInvisiblePath) {
      if (isOracle) {
        // Oracle draws it in green dashed lines to guide the team
        ctx.save();
        ctx.fillStyle = 'rgba(51, 255, 102, 0.1)';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#33ff66';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#33ff66';
        ctx.font = 'bold 11px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('SECRET', plat.x + plat.w / 2, plat.y + plat.h / 2 + 4);
        ctx.restore();
      } else {
        // Other players see absolutely nothing (but collision is still active!)
      }
      return;
    }

    ctx.fillStyle = '#141624';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    
    ctx.strokeStyle = '#2a2f4a';
    ctx.lineWidth = 1;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  });

  // 5. Draw Spikes
  currentState.spikes.forEach(spike => {
    const isOracle = currentState.oracleId && currentState.oracleId === socket.id;
    if (spike.isInvisible) {
      if (!isOracle) return; // Non-oracles don't draw invisible spikes
      
      // Oracle draws it in bright magenta warning style
      ctx.save();
      ctx.fillStyle = 'rgba(255, 44, 220, 0.2)';
      ctx.fillRect(spike.x, spike.y, spike.w, spike.h);
      ctx.strokeStyle = '#ff2cdc';
      ctx.lineWidth = 2;
      ctx.strokeRect(spike.x, spike.y, spike.w, spike.h);
      ctx.restore();
    }

    ctx.fillStyle = spike.isInvisible ? '#ff2cdc' : '#ff2c55';
    ctx.shadowColor = spike.isInvisible ? '#ff2cdc' : '#ff2c55';
    ctx.shadowBlur = 4;
    
    const spikeW = 20;
    const spikeH = spike.h;
    const spikesCount = Math.ceil(spike.w / spikeW);
    
    // Draw row of spike triangles
    for (let i = 0; i < spikesCount; i++) {
      const sx = spike.x + i * spikeW;
      ctx.beginPath();
      if (spike.id === 'ceil_spikes') {
        // Pointing down spikes for ceiling obstacle
        ctx.moveTo(sx, spike.y);
        ctx.lineTo(sx + spikeW / 2, spike.y + spikeH);
        ctx.lineTo(sx + spikeW, spike.y);
      } else {
        // Pointing up spikes
        ctx.moveTo(sx, spike.y + spikeH);
        ctx.lineTo(sx + spikeW / 2, spike.y);
        ctx.lineTo(sx + spikeW, spike.y + spikeH);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  });

  // 6. Draw Exit Door
  const door = currentState.door;
  ctx.save();
  // Outer frame glow
  ctx.shadowColor = currentState.key.collected ? 'var(--neon-yellow)' : 'rgba(255, 255, 255, 0.2)';
  ctx.shadowBlur = 15;
  ctx.strokeStyle = currentState.key.collected ? 'var(--neon-yellow)' : '#333b5c';
  ctx.lineWidth = 5;
  
  // Draw rounded doorway
  ctx.fillStyle = '#05060a';
  ctx.beginPath();
  ctx.roundRect(door.x, door.y, door.w, door.h, [20, 20, 0, 0]);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Draw locking keyhole if key not collected, or portal waves if open
  if (!currentState.key.collected) {
    ctx.fillStyle = '#22273d';
    ctx.beginPath();
    ctx.arc(door.x + door.w / 2, door.y + door.h / 2 - 5, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(door.x + door.w / 2 - 4, door.y + door.h / 2);
    ctx.lineTo(door.x + door.w / 2 + 4, door.y + door.h / 2);
    ctx.lineTo(door.x + door.w / 2 + 6, door.y + door.h / 2 + 15);
    ctx.lineTo(door.x + door.w / 2 - 6, door.y + door.h / 2 + 15);
    ctx.closePath();
    ctx.fill();
  } else {
    // Portal vortex effect
    const time = Date.now() * 0.005;
    ctx.strokeStyle = 'rgba(255, 204, 0, 0.3)';
    ctx.lineWidth = 2;
    for (let r = 5; r < 25; r += 5) {
      ctx.save();
      ctx.translate(door.x + door.w / 2, door.y + door.h / 2);
      ctx.rotate(time * (10 / r));
      ctx.beginPath();
      // Draw ellipse
      ctx.ellipse(0, 0, r * 0.6, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Draw Golden Key
  const key = currentState.key;
  if (!key.collected) {
    ctx.save();
    ctx.shadowColor = 'var(--neon-yellow)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'var(--neon-yellow)';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    
    // Draw key handle circle
    ctx.beginPath();
    ctx.arc(key.x + 6, key.y + key.h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Draw key shaft
    ctx.fillRect(key.x + 12, key.y + key.h / 2 - 2, 12, 4);
    ctx.strokeRect(key.x + 12, key.y + key.h / 2 - 2, 12, 4);
    
    // Draw key teeth
    ctx.fillRect(key.x + 20, key.y + key.h / 2 + 2, 3, 5);
    ctx.fillRect(key.x + 24, key.y + key.h / 2 + 2, 3, 5);
    
    ctx.restore();
  }

  // 8. Draw Pushable Blocks
  currentState.blocks.forEach(b => {
    const lb = localBlockData[b.id] || { drawX: b.x, drawY: b.y };
    // Interpolate
    lb.drawX += (b.x - lb.drawX) * 0.35;
    lb.drawY += (b.y - lb.drawY) * 0.35;

    ctx.save();
    if (b.isWheel) {
      const centerX = lb.drawX + b.w / 2;
      const centerY = lb.drawY + b.h / 2;
      const radius = b.w / 2;
      const rotationAngle = lb.drawX * 0.04;

      // Outer ring glow
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'var(--neon-blue)';
      ctx.strokeStyle = 'var(--neon-blue)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - 15, 0, Math.PI * 2);
      ctx.stroke();

      // Draw Spokes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const spokeAngle = rotationAngle + (i * Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(spokeAngle) * (radius - 5), centerY + Math.sin(spokeAngle) * (radius - 5));
        ctx.stroke();
      }

      // Draw Center Cap
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#2c304a';
      ctx.fillRect(lb.drawX, lb.drawY, b.w, b.h);
      
      // Highlight border
      ctx.strokeStyle = '#4e5580';
      ctx.lineWidth = 3;
      ctx.strokeRect(lb.drawX, lb.drawY, b.w, b.h);
      
      // Draw metal grid rivet details inside block
      ctx.fillStyle = '#1c1e30';
      ctx.fillRect(lb.drawX + 8, lb.drawY + 8, b.w - 16, b.h - 16);
      
      ctx.fillStyle = '#a0a5c0';
      // Rivets
      const rivets = [
        {x: 4, y: 4}, {x: b.w - 6, y: 4},
        {x: 4, y: b.h - 6}, {x: b.w - 6, y: b.h - 6}
      ];
      rivets.forEach(rivet => {
        ctx.beginPath();
        ctx.arc(lb.drawX + rivet.x, lb.drawY + rivet.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    
    // Draw weight & push info label above block
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.roundRect(lb.drawX + b.w / 2 - 30, lb.drawY - 28, 60, 20, 6);
    ctx.fill();
    
    const met = b.pushersCount >= b.weight;
    ctx.fillStyle = met ? 'var(--neon-green)' : 'var(--neon-yellow)';
    ctx.font = 'bold 11px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText(`💪 ${b.pushersCount}/${b.weight}`, lb.drawX + b.w / 2, lb.drawY - 14);
    
    ctx.restore();
  });

  // Blackout overlay for Level 3 (index 2)
  if (currentState.level === 2) {
    const inDarkZone = currentState.players.some(p => p.x > 380 && p.x < 870);
    if (inDarkZone) {
      ctx.save();
      // Draw dark background mask
      ctx.fillStyle = 'rgba(10, 12, 22, 0.98)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Cut holes of light around each living player
      ctx.globalCompositeOperation = 'destination-out';
      currentState.players.forEach(p => {
        if (p.isDead) return;
        const lp = localPlayerData[p.id] || { drawX: p.x, drawY: p.y };
        const scale = p.scale || 1.0;
        const x = lp.drawX + (16 * scale);
        const y = lp.drawY + (16 * scale);
        const lightRadius = 45 * scale;
        
        const grad = ctx.createRadialGradient(x, y, 5, x, y, lightRadius);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, lightRadius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  }

  // 8.5 Draw Rope Chain for Level 5 (index 4)
  if (currentState.level === 4) {
    const alivePlayers = currentState.players.filter(p => !p.isDead);
    for (let i = 0; i < alivePlayers.length - 1; i++) {
      const p1 = alivePlayers[i];
      const p2 = alivePlayers[i + 1];
      
      const lp1 = localPlayerData[p1.id] || { drawX: p1.x, drawY: p1.y };
      const lp2 = localPlayerData[p2.id] || { drawX: p2.x, drawY: p2.y };
      
      const scale1 = p1.scale || 1.0;
      const scale2 = p2.scale || 1.0;
      
      // Calculate rope anchoring center coordinates
      const x1 = lp1.drawX + (16 * scale1);
      const y1 = lp1.drawY + (16 * scale1);
      const x2 = lp2.drawX + (16 * scale2);
      const y2 = lp2.drawY + (16 * scale2);
      
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const restLength = 110;
      
      ctx.save();
      
      // Draw base neon orange thick rope with shadow glow
      ctx.strokeStyle = '#e67e22';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#e67e22';
      ctx.shadowBlur = 8;
      
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      
      // Quadratic bezier curve mid-point calculation for slack/hang
      const midX = (x1 + x2) / 2;
      let midY = (y1 + y2) / 2;
      
      if (dist < restLength) {
        // Sag down more when players are closer
        const slack = (restLength - dist) * 0.7;
        midY += slack;
      }
      
      ctx.quadraticCurveTo(midX, midY, x2, y2);
      ctx.stroke();
      
      // Inner glowing core thread
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 1.8;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(midX, midY, x2, y2);
      ctx.stroke();
      
      ctx.restore();
    }
  }

  // 9. Draw Players
  currentState.players.forEach(p => {
    const lp = localPlayerData[p.id] || { drawX: p.x, drawY: p.y, squashX: 1, squashY: 1 };
    if (p.isDead) return; // don't draw dead players

    const scale = p.scale || 1.0;

    // Interpolation
    lp.drawX += (p.x - lp.drawX) * 0.35;
    lp.drawY += (p.y - lp.drawY) * 0.35;
    
    // Squish decay
    lp.squashX += (1 - lp.squashX) * 0.15;
    lp.squashY += (1 - lp.squashY) * 0.15;

    ctx.save();
    
    // Anchor scales to bottom-center of player body
    const playerWidth = 32;
    const playerHeight = 32;
    ctx.translate(lp.drawX + (playerWidth * scale) / 2, lp.drawY + playerHeight * scale);
    ctx.scale(lp.squashX * scale, lp.squashY * scale);

    // Draw Magnetic Polarities behind body if in Level 4
    if (p.polarity) {
      ctx.save();
      ctx.globalAlpha = 0.4 + Math.sin(Date.now() * 0.015) * 0.15; // Pulse glow
      ctx.shadowBlur = 15;
      ctx.shadowColor = p.polarity === 'red' ? '#ff3366' : '#33ccff';
      ctx.fillStyle = p.polarity === 'red' ? '#ff3366' : '#33ccff';
      ctx.beginPath();
      ctx.arc(0, -playerHeight / 2, 22, 0, Math.PI * 2);
      ctx.fill();

      // Plus or minus sign
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px Outfit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.polarity === 'red' ? '+' : '-', 0, -playerHeight / 2);
      ctx.restore();
    }

    // Draw main body shape
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(-playerWidth / 2, -playerHeight, playerWidth, playerHeight, 8);
    ctx.fill();
    
    // Body subtle white gradient cover for 3D/depth look
    const grad = ctx.createLinearGradient(0, -playerHeight, 0, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-playerWidth / 2, -playerHeight, playerWidth, playerHeight, 8);
    ctx.fill();

    // Body border outline
    ctx.strokeStyle = '#ffffffaa';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw face eyes (Pico Park style)
    const eyeRadius = 5;
    const pupilRadius = 2.2;
    
    // Compute eye look offset based on horizontal velocity
    let eyeOffsetX = 0;
    if (p.vx > 0) eyeOffsetX = 2.5;
    else if (p.vx < 0) eyeOffsetX = -2.5;
    
    let eyeOffsetY = 0;
    if (p.vy < -0.5) eyeOffsetY = -2; // look up when jumping
    else if (p.vy > 1) eyeOffsetY = 1; // look down when falling

    // Drawing White eyes circles
    ctx.fillStyle = '#ffffff';
    // Left eye
    ctx.beginPath();
    ctx.arc(-7 + eyeOffsetX * 0.5, -20 + eyeOffsetY * 0.5, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    // Right eye
    ctx.beginPath();
    ctx.arc(7 + eyeOffsetX * 0.5, -20 + eyeOffsetY * 0.5, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Drawing Pupils
    ctx.fillStyle = '#000000';
    // Left pupil
    ctx.beginPath();
    ctx.arc(-7 + eyeOffsetX, -20 + eyeOffsetY, pupilRadius, 0, Math.PI * 2);
    ctx.fill();
    // Right pupil
    ctx.beginPath();
    ctx.arc(7 + eyeOffsetX, -20 + eyeOffsetY, pupilRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Draw nickname above player (and add crown/magic symbol if Oracle)
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Outfit, Noto Sans TC';
    ctx.textAlign = 'center';
    // Subtle text shadow
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;

    const isOracle = currentState.oracleId && p.id === currentState.oracleId;
    const oraclePrefix = isOracle ? '🔮 ' : '';
    ctx.fillText(oraclePrefix + p.name, lp.drawX + (playerWidth * scale) / 2, lp.drawY - 8);
    
    // Highlight if player is self
    if (p.id === socket.id) {
      ctx.fillStyle = 'var(--neon-blue)';
      ctx.beginPath();
      ctx.moveTo(lp.drawX + (playerWidth * scale) / 2 - 4, lp.drawY - 22);
      ctx.lineTo(lp.drawX + (playerWidth * scale) / 2 + 4, lp.drawY - 22);
      ctx.lineTo(lp.drawX + (playerWidth * scale) / 2, lp.drawY - 17);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });

  // 10. Update & Draw Particles
  particles.forEach((part, index) => {
    part.update();
    part.draw(ctx);
    if (part.life <= 0) {
      particles.splice(index, 1);
    }
  });

  ctx.restore(); // restores canvas shake translation
}

// Start visual render loop
requestAnimationFrame(draw);

// 4.5. Mobile Touch Controls Initialization
function initMobileControls() {
  const joystickBase = document.getElementById('joystick-base');
  const joystickKnob = document.getElementById('joystick-knob');
  const btnMobileJump = document.getElementById('btn-mobile-jump');
  const btnMobilePolarity = document.getElementById('btn-mobile-polarity');

  if (!joystickBase || !joystickKnob) return;

  let dragStart = null;
  let activePointerId = null;
  const maxDragDist = 28; // px (relative to 90px container)

  function handleJoystickMove(currentX, currentY) {
    if (!dragStart) return;
    
    let dx = currentX - dragStart.x;
    let dy = currentY - dragStart.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    
    // Limit to max distance
    if (dist > maxDragDist) {
      dx = (dx / dist) * maxDragDist;
      dy = (dy / dist) * maxDragDist;
    }
    
    // Position knob
    joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    joystickKnob.classList.add('active');

    // Interpret inputs
    const deadzone = 8;
    let left = false;
    let right = false;
    
    if (dx > deadzone) {
      right = true;
    } else if (dx < -deadzone) {
      left = true;
    }
    
    const wasLeft = keysPressed.left;
    const wasRight = keysPressed.right;
    
    keysPressed.left = left;
    keysPressed.right = right;
    
    if ((wasLeft !== left || wasRight !== right) && currentState) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  }

  function handleJoystickRelease() {
    dragStart = null;
    activePointerId = null;
    joystickKnob.style.transform = 'translate(-50%, -50%)';
    joystickKnob.classList.remove('active');
    
    const wasLeft = keysPressed.left;
    const wasRight = keysPressed.right;
    
    keysPressed.left = false;
    keysPressed.right = false;
    
    if ((wasLeft || wasRight) && currentState) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  }

  joystickBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joystickBase.setPointerCapture(e.pointerId);
    activePointerId = e.pointerId;
    
    // We anchor start drag position to center of joystickBase
    const rect = joystickBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    dragStart = { x: centerX, y: centerY };
    handleJoystickMove(e.clientX, e.clientY);
  });

  joystickBase.addEventListener('pointermove', (e) => {
    if (dragStart && e.pointerId === activePointerId) {
      e.preventDefault();
      handleJoystickMove(e.clientX, e.clientY);
    }
  });

  const releaseEvents = ['pointerup', 'pointercancel', 'pointerleave'];
  releaseEvents.forEach(evt => {
    joystickBase.addEventListener(evt, (e) => {
      if (e.pointerId === activePointerId) {
        e.preventDefault();
        handleJoystickRelease();
      }
    });
  });

  // Jump Button (Hold to jump, release to stop)
  btnMobileJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btnMobileJump.setPointerCapture(e.pointerId);
    
    const wasPressed = keysPressed.up;
    keysPressed.up = true;
    
    if (!wasPressed && currentState) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  });

  btnMobileJump.addEventListener('pointerup', (e) => {
    e.preventDefault();
    const wasPressed = keysPressed.up;
    keysPressed.up = false;
    
    if (wasPressed && currentState) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  });
  
  btnMobileJump.addEventListener('pointercancel', (e) => {
    e.preventDefault();
    const wasPressed = keysPressed.up;
    keysPressed.up = false;
    if (wasPressed && currentState) {
      socket.emit('player_input', {
        roomCode: currentRoomCode,
        inputs: keysPressed
      });
    }
  });

  // Polarity switch
  btnMobilePolarity.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (currentState && currentState.level === 3) {
      socket.emit('toggle_polarity', { roomCode: currentRoomCode });
    }
  });

  // Fullscreen toggle binding
  const btnFullscreen = document.getElementById('btn-fullscreen');
  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', (e) => {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
          console.warn(`無法進入全螢幕模式: ${err.message}`);
        });
      } else {
        document.exitFullscreen();
      }
    });

    // Sync button text based on fullscreen state
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) {
        btnFullscreen.textContent = '🚪 退出全螢幕';
        btnFullscreen.style.background = 'rgba(255, 51, 102, 0.4)';
        btnFullscreen.style.borderColor = 'var(--neon-pink)';
      } else {
        btnFullscreen.textContent = '📱 全螢幕';
        btnFullscreen.style.background = 'rgba(9, 10, 15, 0.5)';
        btnFullscreen.style.borderColor = 'var(--border-glass)';
      }
    });
  }
}

// Run mobile bindings initialization
initMobileControls();
