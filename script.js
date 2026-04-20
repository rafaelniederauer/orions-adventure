const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800; canvas.height = 600;

const scoreEl = document.getElementById('score');
const waveEl = document.getElementById('wave');
const healthBar = document.getElementById('health-bar');
const hudCoins = document.getElementById('hud-coins');
const thunderStatusWrap = document.getElementById('thunder-status-wrap');
const specialStatusWrap = document.getElementById('special-status-wrap');
const superShieldStatusWrap = document.getElementById('super-shield-status-wrap');
const thunderStatus = document.getElementById('thunder-status');
const specialStatus = document.getElementById('special-status');
const superShieldStatus = document.getElementById('super-shield-status');

const startScreen = document.getElementById('start-screen');
const bossSelectScreen = document.getElementById('boss-select-screen');
const shopScreen = document.getElementById('shop-screen');
const armoryScreen = document.getElementById('armory-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const victoryScreen = document.getElementById('victory-screen');
const hud = document.getElementById('hud');

const menuCoins = document.getElementById('menu-coins');
const shopCoins = document.getElementById('shop-coins');
const victoryCoins = document.getElementById('victory-coins');
const finalScoreEl = document.getElementById('final-score');
// Removed select elements replaced by loadout buttons
const buyThunderBtn = document.getElementById('buy-thunder-btn');
const buyMissileBtn = document.getElementById('buy-missile-btn');
const buyNovaBtn = document.getElementById('buy-nova-btn');
const buySuperShieldBtn = document.getElementById('buy-super-shield-btn');
const buyRapidBtn = document.getElementById('buy-rapid-btn');
const buyShieldBtn = document.getElementById('buy-shield-btn');

let gameState = 'INTRO';
let score = 0;
let currentWave = 1;
let maxWaves = 3;
let keys = {};

let globalCoins = 0;
let purchasedItems = { thunder: false, missile: false, nova: false, rapid: false, shield: false, superShield: false };
let equippedWeapon = 'default';
let equippedSpecial = 'none';
let equippedPassive = 'none';
let shieldActive = false;

// Boss Configs
const BOSS_TYPES = {
    'LUNAR': { title: 'LUNAR TROOP', maxHealth: 3000, reward: 5 },
    'SOLAR': { title: 'SOLAR DRONE', maxHealth: 4000, reward: 15 },
    'VOID': { title: 'VOID ENTITY', maxHealth: 5000, reward: 10 },
    'MANTIS': { title: 'CYBER-MANTIS', maxHealth: 3000, reward: 20 },
    'WORM': { title: 'PLASMA WORM', maxHealth: 6000, reward: 20 },
    'OVERLORD': { title: 'STELLAR OVERLORD', maxHealth: 6000, reward: 50 },
    'NULL_CORE': { title: 'THE NULL CORE', maxHealth: 8000, reward: 100 }
};
let currentTargetBoss = 'LUNAR';
let defeatedBosses = { LUNAR: false, SOLAR: false, VOID: false, MANTIS: false, WORM: false, OVERLORD: false, NULL_CORE: false };

window.addEventListener('keydown', e => {
    keys[e.code] = true;
    // Cheat command to unlock everything
    if (e.code === 'KeyU') {
        defeatedBosses.LUNAR = true;
        defeatedBosses.SOLAR = true;
        defeatedBosses.VOID = true;
        defeatedBosses.MANTIS = true;
        defeatedBosses.WORM = true;
        defeatedBosses.OVERLORD = true;
        globalCoins += 500;
        updateUI();
        alert("Cheat Activated: Galaxies Unlocked and +500 Coins!");
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);

const rand = (min, max) => Math.random() * (max - min) + min;

class Star {
    constructor() {
        this.x = rand(0, canvas.width);
        this.y = rand(0, canvas.height);
        this.size = rand(1, 3);
        this.speed = this.size * 0.5;
        this.color = `rgba(255, 255, 255, ${rand(0.1, 0.8)})`;
    }
    update() {
        this.y += this.speed;
        if (this.y > canvas.height) { this.y = 0; this.x = rand(0, canvas.width); }
    }
    draw() {
        let starColor = this.color;
        if (typeof currentTargetBoss !== 'undefined') {
            if (currentTargetBoss === 'SOLAR') starColor = `rgba(255, 200, 0, 0.6)`;
            if (currentTargetBoss === 'VOID') starColor = `rgba(138, 43, 226, 0.6)`;
        }
        ctx.fillStyle = starColor;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}
let stars = Array.from({ length: 150 }, () => new Star());

class Player {
    constructor() {
        this.width = 40; this.height = 40;
        this.x = canvas.width / 2 - this.width / 2; this.y = canvas.height - 60;
        this.speed = 6; this.color = '#0ff';
        this.health = 100; this.maxHealth = 100;
        this.lastShot = 0; this.shootDelay = equippedPassive === 'rapid' ? 125 : 250;

        this.thunderActive = false;
        this.thunderEndTime = 0;
        this.thunderCooldownTime = 0;
        this.novaUsed = false;
        this.superShieldActive = false;
        this.superShieldEndTime = 0;
        this.superShieldCooldownTime = 0;
    }
    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.shadowBlur = 15; ctx.shadowColor = this.color; ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.moveTo(0, -this.height / 2); ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 4); ctx.lineTo(this.width / 2, this.height / 2); ctx.closePath(); ctx.fill();

        if (this.thunderActive) {
            ctx.restore();
            ctx.fillStyle = '#0ff';
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#0ff';
            ctx.fillRect(this.x + this.width / 2 - 10, 0, 20, this.y + this.height / 2);
            return;
        }

        if (this.superShieldActive) {
            ctx.save();
            ctx.strokeStyle = '#0f0';
            ctx.lineWidth = 4;
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#0f0';
            ctx.beginPath();
            ctx.arc(0, 0, this.height, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
            ctx.fill();
            ctx.restore();
        }

        if (keys['Space']) {
            ctx.fillStyle = '#f0a'; ctx.shadowColor = '#f0a';
            ctx.beginPath(); ctx.arc(0, this.height / 2 + 5, 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
    update() {
        if (keys['ArrowLeft'] && this.x > 0) this.x -= this.speed;
        if (keys['ArrowRight'] && this.x < canvas.width - this.width) this.x += this.speed;

        let now = performance.now();

        if (equippedWeapon === 'thunder') {
            if (keys['KeyZ'] && !this.thunderActive && now > this.thunderCooldownTime) {
                this.thunderActive = true;
                this.thunderEndTime = now + 5000;
                this.thunderCooldownTime = now + 20000; // 15s cooldown after ends
            }
            if (this.thunderActive && now > this.thunderEndTime) {
                this.thunderActive = false;
            }
            if (now < this.thunderCooldownTime && !this.thunderActive) {
                thunderStatus.innerText = 'COOLDOWN';
                thunderStatus.style.color = '#f00';
            } else if (!this.thunderActive) {
                thunderStatus.innerText = 'READY (Press Z)';
                thunderStatus.style.color = '#0ff';
            } else {
                thunderStatus.innerText = 'FIRING!';
                thunderStatus.style.color = '#ff0';
            }
        }

        if (equippedSpecial === 'nova') {
            if (keys['KeyX'] && !this.novaUsed) {
                this.novaUsed = true;
                specialStatus.innerText = 'USED';
                specialStatus.style.color = '#555';
                triggerNovaBomb();
            }
        } else if (equippedSpecial === 'superShield') {
            if (keys['KeyC'] && !this.superShieldActive && now > this.superShieldCooldownTime) {
                this.superShieldActive = true;
                this.superShieldEndTime = now + 5000;
                this.superShieldCooldownTime = now + 20000; // 15s cooldown
            }
            if (this.superShieldActive && now > this.superShieldEndTime) {
                this.superShieldActive = false;
            }
            if (now < this.superShieldCooldownTime && !this.superShieldActive) {
                superShieldStatus.innerText = 'COOLDOWN';
                superShieldStatus.style.color = '#f00';
            } else if (!this.superShieldActive) {
                superShieldStatus.innerText = 'READY (Press C)';
                superShieldStatus.style.color = '#0ff';
            } else {
                superShieldStatus.innerText = 'ACTIVE!';
                superShieldStatus.style.color = '#0f0';
            }
        }

        if (keys['Space'] && performance.now() - this.lastShot > this.shootDelay && !this.thunderActive) {
            if (equippedWeapon === 'missile') {
                let p = new Projectile(this.x + this.width / 2, this.y, -12, '#ffaa00', true);
                p.width = 12; p.height = 30; p.isMissile = true; p.bounce = false;
                projectiles.push(p);
                this.lastShot = performance.now() + 150;
            } else {
                projectiles.push(new Projectile(this.x + this.width / 2, this.y, -10, '#0ff', true));
                this.lastShot = performance.now();
            }
        }
    }
    takeDamage(amount) {
        if (gameState === 'PLAYER_DYING' || this.superShieldActive) return;
        this.health = Math.max(0, this.health - amount);
        healthBar.style.width = `${(this.health / this.maxHealth) * 100}%`;
        createParticles(this.x + this.width / 2, this.y + this.height / 2, '#f00', 15);
        if (this.health <= 0) {
            gameState = 'PLAYER_DYING';
            this.deathTime = performance.now();
            createParticles(this.x + this.width / 2, this.y + this.height / 2, '#0ff', 150);
            createParticles(this.x + this.width / 2, this.y + this.height / 2, '#fff', 80);
        }
    }
}

class Projectile {
    constructor(x, y, arg3, arg4, arg5, arg6, arg7, arg8, arg9) {
        this.x = x; this.y = y; this.markedForDeletion = false;
        if (typeof arg4 === 'string') {
            this.vx = 0; this.vy = arg3; this.color = arg4; this.isPlayer = arg5;
            this.bounce = false; this.width = 4; this.height = 15;
        } else {
            this.vx = arg3; this.vy = arg4; this.color = arg5; this.isPlayer = arg6;
            this.bounce = arg7 || false; this.width = arg8 || 4; this.height = arg9 || 15;
        }
    }
    draw() {
        ctx.fillStyle = this.color; ctx.shadowBlur = 10; ctx.shadowColor = this.color;
        ctx.fillRect(this.x - this.width / 2, this.y, this.width, this.height);
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        if (this.bounce) { if (this.x <= 0 || this.x >= canvas.width) this.vx *= -1; }
        if (this.y < -this.height || this.y > canvas.height) this.markedForDeletion = true;
    }
}

class Alien {
    constructor(x, y) {
        this.x = x; this.y = y; this.width = 30; this.height = 30;
        this.color = '#8a2be2'; this.markedForDeletion = false; this.points = 100;
        this.animationTimer = rand(0, Math.PI * 2);
    }
    draw() {
        ctx.save(); ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        let hover = Math.sin(performance.now() / 200 + this.animationTimer) * 3; ctx.translate(0, hover);
        ctx.shadowBlur = 15; ctx.shadowColor = this.color; ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.arc(0, 0, this.width / 2, Math.PI, 0);
        ctx.lineTo(this.width / 2, this.height / 3); ctx.lineTo(-this.width / 2, this.height / 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f0f'; ctx.beginPath(); ctx.arc(0, -5, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    update(velocityX, velocityY) {
        this.x += velocityX; this.y += velocityY;
        let shootChance = 0.001 + (typeof currentWave !== 'undefined' ? currentWave * 0.0015 : 0.001);
        if (Math.random() < shootChance) projectiles.push(new Projectile(this.x + this.width / 2, this.y + this.height, +5, '#f0f', false));
    }
}

class Boss {
    constructor(type) {
        let conf = BOSS_TYPES[type];
        this.width = type === 'SOLAR' ? 120 : (type === 'VOID' ? 150 : 200);
        this.height = type === 'SOLAR' ? 120 : (type === 'VOID' ? 150 : 100);
        if (['MANTIS', 'WORM', 'OVERLORD', 'NULL_CORE'].includes(type)) {
            this.width = type === 'WORM' ? 300 : (type === 'OVERLORD' ? 250 : (type === 'NULL_CORE' ? 400 : 120));
            this.height = type === 'WORM' ? 80 : (type === 'OVERLORD' ? 200 : (type === 'NULL_CORE' ? 120 : 150));
        }
        this.x = canvas.width / 2 - this.width / 2; this.y = -200; this.targetY = 50;
        this.health = conf.maxHealth; this.maxHealth = conf.maxHealth; this.reward = conf.reward;
        this.type = type;
        this.color = type === 'LUNAR' ? '#ff007f' : (type === 'SOLAR' ? '#ffcc00' : '#8a2be2');
        if (['MANTIS', 'WORM', 'OVERLORD', 'NULL_CORE'].includes(type)) {
            this.color = type === 'MANTIS' ? '#0f0' : (type === 'WORM' ? '#0ff' : (type === 'NULL_CORE' ? '#ff00ff' : '#fff'));
        }
        this.speedX = 3; this.dirX = 1; this.markedForDeletion = false;
        this.attackPhase = 0; this.lastAttack = performance.now(); this.fase = 1;
    }
    draw() {
        ctx.save(); ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        let pulse = Math.sin(performance.now() / (200 / this.fase)) * (5 * this.fase);
        ctx.shadowBlur = 30 + pulse; ctx.shadowColor = this.color;

        let currentColor = this.color;
        if (this.fase === 2) currentColor = '#ff8000';
        if (this.fase === 3) currentColor = '#ff0000';
        ctx.fillStyle = currentColor; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;

        if (this.type === 'LUNAR') {
            ctx.beginPath(); ctx.moveTo(0, this.height / 2); ctx.lineTo(this.width / 2, 0);
            ctx.lineTo(this.width / 2 - 20, -this.height / 2); ctx.lineTo(-this.width / 2 + 20, -this.height / 2);
            ctx.lineTo(-this.width / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (this.type === 'SOLAR') {
            ctx.beginPath(); ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            for (let i = 0; i < 8; i++) {
                ctx.rotate(Math.PI / 4);
                ctx.fillRect(this.width / 2, -10, 20, 20);
            }
        } else if (this.type === 'VOID') {
            ctx.beginPath(); ctx.moveTo(0, -this.height / 2); ctx.lineTo(this.width / 2, 0);
            ctx.lineTo(0, this.height / 2); ctx.lineTo(-this.width / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (this.type === 'MANTIS') {
            ctx.beginPath(); ctx.moveTo(0, -this.height / 2); ctx.lineTo(this.width / 2, 0); ctx.lineTo(-this.width / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(this.width / 2, this.height / 2); ctx.lineTo(-this.width / 2, this.height / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (this.type === 'WORM') {
            for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 50, Math.sin(pulse + i) * 20, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        } else if (this.type === 'OVERLORD') {
            ctx.beginPath(); ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.moveTo(-this.width / 2, -20); ctx.lineTo(0, -this.height / 2 - 40); ctx.lineTo(this.width / 2, -20); ctx.closePath(); ctx.fill();
        } else if (this.type === 'NULL_CORE') {
            ctx.beginPath(); ctx.moveTo(-this.width / 2, 0); ctx.lineTo(0, -this.height / 2); ctx.lineTo(this.width / 2, 0); ctx.lineTo(0, this.height / 2); ctx.closePath();
            ctx.fillStyle = '#10002b'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, 40 + pulse, 0, Math.PI * 2); ctx.fillStyle = '#ff00ff'; ctx.fill();
            for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.fillRect(this.width / 3, -5, 40, 10); }
        }

        ctx.fillStyle = '#ff0'; ctx.beginPath(); ctx.arc(0, 0, 20 + pulse / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();

        // Health bar
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'; ctx.fillRect(this.x, this.y - 20, this.width, 10);
        ctx.fillStyle = currentColor; ctx.shadowBlur = 10; ctx.shadowColor = currentColor;
        ctx.fillRect(this.x, this.y - 20, this.width * (this.health / this.maxHealth), 10);
        ctx.fillStyle = '#fff'; ctx.font = '16px Orbitron'; ctx.shadowBlur = 0;
        ctx.fillText(`FASE ${this.fase}`, this.x + this.width / 2 - 40, this.y - 30);
    }
    update() {
        if (this.y < this.targetY) {
            this.y += 2;
            if (this.y >= this.targetY) this.lastAttack = performance.now() - 5000; // Attack immediately!
            return;
        }
        if (this.health <= this.maxHealth * 0.35) { this.fase = 3; this.speedX = this.type === 'SOLAR' ? 5 : 7; }
        else if (this.health <= this.maxHealth * 0.7) { this.fase = 2; this.speedX = this.type === 'SOLAR' ? 4 : 5; }
        else { this.fase = 1; this.speedX = 3; }
        if (['MANTIS', 'WORM', 'OVERLORD', 'NULL_CORE'].includes(this.type)) {
            this.speedX = this.type === 'MANTIS' ? (this.fase === 3 ? 12 : 8) : (this.type === 'WORM' ? 3 : (this.type === 'NULL_CORE' ? 6 : 2));
        }

        if (this.type === 'VOID' && this.fase >= 2 && Math.random() < 0.01) {
            this.x = rand(0, canvas.width - this.width);
            createParticles(this.x + this.width / 2, this.y + this.height / 2, this.color, 20);
        } else {
            this.x += this.speedX * this.dirX;
            if (this.x <= 0 || this.x + this.width >= canvas.width) this.dirX *= -1;
        }

        let now = performance.now(); let attackCooldown = 1000 - (this.fase * 200); // Shoot MUCH faster
        if (this.type === 'NULL_CORE') attackCooldown = 2000 - (this.fase * 300); // Moderately aggressive
        if (now - this.lastAttack > attackCooldown) {
            this.lastAttack = now; this.attackPhase = (this.attackPhase + 1) % 4;

            if (this.type === 'LUNAR') {
                if (this.attackPhase === 0 || this.attackPhase === 2) {
                    for (let i = -3; i <= 3; i++) projectiles.push(new Projectile(this.x + this.width / 2 + (i * 30), this.y + this.height, 0, 7 + this.fase, '#ff0', false, false, 8, 30));
                } else if (this.attackPhase === 1) {
                    for (let i = 0; i < 8 + this.fase * 3; i++) projectiles.push(new Projectile(this.x + this.width / 2 + rand(-100, 100), this.y + this.height - 20, 0, rand(5, 9) + this.fase, '#ff0f7f', false, false, 10, 25));
                } else if (this.attackPhase === 3) {
                    let count = this.fase === 3 ? 10 : 6;
                    for (let i = 0; i < count; i++) projectiles.push(new Projectile(this.x + 20 + i * (this.width / count), this.y + this.height, 0, 10, '#ff0000', false, false, 15, 40)); // massive red lasers
                }
            } else if (this.type === 'SOLAR') {
                for (let i = 0; i < 6 + this.fase * 2; i++) {
                    projectiles.push(new Projectile(this.x + this.width / 2, this.y + this.height / 2, rand(-6, 6), rand(2, 6), '#ffcc00', false, true));
                }
            } else if (this.type === 'VOID') {
                for (let i = 0; i < 3 + this.fase; i++) {
                    let p = new Projectile(this.x + this.width / 2, this.y + this.height, 0, 6 + this.fase, '#ff00ff', false);
                    if (player && player.x > p.x) p.vx = 2; else p.vx = -2;
                    projectiles.push(p);
                }
            } else if (this.type === 'MANTIS') {
                for (let i = 0; i < 1 + this.fase; i++) {
                    projectiles.push(new Projectile(this.x + this.width / 2, this.y + this.height, rand(-10, 10), 5 + this.fase, '#0f0', false, true, 4, 30));
                }
            } else if (this.type === 'WORM') {
                for (let i = -2; i <= 2; i++) {
                    projectiles.push(new Projectile(this.x + this.width / 2 + (i * 40), this.y + this.height + Math.sin(now) * 30, i * 1.5, 4 + this.fase, '#0ff', false, false, 20, 20));
                }
            } else if (this.type === 'OVERLORD') {
                let pcolor = this.attackPhase % 2 === 0 ? '#fff' : '#ff0';
                for (let i = 0; i < 5 + this.fase * 2; i++) {
                    projectiles.push(new Projectile(this.x + this.width / 2 + rand(-150, 150), this.y + this.height / 2 + rand(-50, 50), rand(-6, 6), rand(3, 6), pcolor, false, true, 8, 8));
                }
            } else if (this.type === 'NULL_CORE') {
                for (let i = 0; i < 8 + this.fase * 5; i++) {
                    let angle = rand(0, Math.PI);
                    let spd = rand(2, 5); // Much slower projectiles
                    projectiles.push(new Projectile(this.x + this.width / 2 + Math.cos(angle) * 100, this.y + this.height / 2 + Math.sin(angle) * 50, Math.cos(angle) * spd, Math.sin(angle) * spd + 3, '#ff00ff', false, true, 10, 10));
                }
                // Boss spawns aliens!
                let numSpawns = this.fase === 3 ? 3 : this.fase;
                for (let i = 0; i < numSpawns; i++) {
                    aliens.push(new Alien(this.x + this.width / 2 + rand(-200, 200), this.y + this.height));
                }
            }
        }
    }
    takeDamage(amount) {
        if (gameState === 'BOSS_DYING') return;
        this.health -= amount;
        createParticles(this.x + rand(0, this.width), this.y + rand(0, this.height), this.color, 5);
        if (this.health <= 0) {
            this.markedForDeletion = true;
            defeatedBosses[this.type] = true;
            createParticles(this.x + this.width / 2, this.y + this.height / 2, '#ff0', 150);
            createParticles(this.x + this.width / 2, this.y + this.height / 2, '#fff', 80);
            score += 5000; globalCoins += this.reward;
            gameState = 'BOSS_DYING';
            this.deathTime = performance.now();
        }
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color; let angle = rand(0, Math.PI * 2); let speed = rand(2, 6);
        this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed; this.life = 1.0; this.decay = rand(0.02, 0.05); this.size = rand(2, 5);
    }
    update() { this.x += this.vx; this.y += this.vy; this.life -= this.decay; }
    draw() { ctx.save(); ctx.globalAlpha = this.life; ctx.fillStyle = this.color; ctx.shadowBlur = 10; ctx.shadowColor = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
}

function createParticles(x, y, color, count) { for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color)); }

let player; let aliens = []; let projectiles = []; let particles = []; let boss = null;
let alienGrid = { velocityX: 2 };

function spawnWave(waveNum) {
    aliens = []; let rows = 2 + waveNum; let cols = 10; let padding = 20; let startX = 50; let startY = 80;
    alienGrid.velocityX = 1.5 + (waveNum * 0.15);
    for (let r = 0; r < rows; r++) { for (let c = 0; c < cols; c++) { aliens.push(new Alien(startX + c * (30 + padding), startY + r * (30 + padding))); } }
}

function initGame() {
    hud.classList.remove('hidden');
    player = new Player(); projectiles = []; particles = []; boss = null; score = 0; currentWave = 1;
    updateScore(); player.health = player.maxHealth; healthBar.style.width = '100%';
    shieldActive = (equippedPassive === 'shield');

    // UI prep
    if (equippedWeapon === 'thunder') { thunderStatusWrap.classList.remove('hidden'); } else { thunderStatusWrap.classList.add('hidden'); }
    if (equippedSpecial === 'nova') { specialStatusWrap.classList.remove('hidden'); specialStatus.innerText = 'READY (Press X)'; specialStatus.style.color = '#0ff'; } else { specialStatusWrap.classList.add('hidden'); }
    if (equippedSpecial === 'superShield') { superShieldStatusWrap.classList.remove('hidden'); superShieldStatus.innerText = 'READY (Press C)'; superShieldStatus.style.color = '#0ff'; } else { superShieldStatusWrap.classList.add('hidden'); }

    spawnWave(currentWave);
    gameState = 'PLAYING';
}

function updateScore() {
    scoreEl.innerText = score; hudCoins.innerText = globalCoins;
    if (gameState === 'BOSS') waveEl.innerText = 'BOSS'; else waveEl.innerText = currentWave;
}

const endStoryScreen = document.getElementById('end-story-screen');
const finishGameBtn = document.getElementById('finish-game-btn');
finishGameBtn.addEventListener('click', () => {
    gameState = 'START_MENU';
    switchScreen(startScreen);
});

function endGame(state, reward = 0) {
    if (state === 'VICTORY' && currentTargetBoss === 'NULL_CORE') {
        gameState = 'ENDING';
        hud.classList.add('hidden');
        switchScreen(endStoryScreen);
        typeEndStoryText("The Null Core has collapsed... The Cosmic Invaders are no more... You have saved the Orion Sector... and secured the future of humanity. THANK YOU FOR PLAYING!");
        return;
    }
    gameState = state;
    hud.classList.add('hidden');
    if (state === 'GAMEOVER') { gameOverScreen.classList.remove('hidden'); finalScoreEl.innerText = score; }
    else if (state === 'VICTORY') { victoryScreen.classList.remove('hidden'); victoryCoins.innerText = reward; }
}

function typeEndStoryText(text) {
    let display = document.getElementById('end-story-text-display');
    display.innerText = "";
    let i = 0;
    let interval = setInterval(() => {
        display.innerText += text[text.length === i ? i - 1 : i];
        i++;
        if (i >= text.length) clearInterval(interval);
    }, 50);
}

function checkCollision(sq1, sq2) {
    return (sq1.x < sq2.x + sq2.width && sq1.x + sq1.width > sq2.x && sq1.y < sq2.y + sq2.height && sq1.y + sq1.height > sq2.y);
}

function triggerNovaBomb() {
    projectiles = projectiles.filter(p => p.isPlayer); // wipe enemy bullets
    aliens.forEach(a => { createParticles(a.x + a.width / 2, a.y + a.height / 2, a.color, 15); score += a.points; });
    aliens = [];
    if (boss) boss.takeDamage(1000);

    let flash = document.createElement('div');
    flash.style.position = 'absolute'; flash.style.top = '0'; flash.style.left = '0';
    flash.style.width = '100%'; flash.style.height = '100%'; flash.style.backgroundColor = '#fff';
    flash.style.zIndex = '999'; flash.style.transition = 'opacity 0.5s'; flash.style.pointerEvents = 'none';
    document.getElementById('game-container').appendChild(flash);
    setTimeout(() => flash.style.opacity = '0', 50);
    setTimeout(() => flash.remove(), 550);
}

function runThunderLaserCollision() {
    if (!player.thunderActive) return;
    let beam = { x: player.x + player.width / 2 - 10, y: 0, width: 20, height: player.y };
    if (boss && checkCollision(beam, boss)) { boss.takeDamage(10); } // Huge DPS
    for (let j = aliens.length - 1; j >= 0; j--) {
        let a = aliens[j];
        if (checkCollision(beam, a)) { createParticles(a.x + a.width / 2, a.y + a.height / 2, a.color, 15); score += a.points; updateScore(); aliens.splice(j, 1); }
    }

    // Destroy enemy projectiles during Null Core boss fight
    if (boss && boss.type === 'NULL_CORE') {
        for (let j = projectiles.length - 1; j >= 0; j--) {
            let p = projectiles[j];
            if (!p.isPlayer && !p.markedForDeletion && checkCollision(beam, p)) {
                p.markedForDeletion = true;
                createParticles(p.x, p.y, p.color, 5);
            }
        }
    }
}

function update() {
    stars.forEach(s => s.update());

    if (gameState === 'PLAYER_DYING' || gameState === 'BOSS_DYING') {
        for (let i = particles.length - 1; i >= 0; i--) { particles[i].update(); if (particles[i].life <= 0) particles.splice(i, 1); }
        if (gameState === 'PLAYER_DYING' && performance.now() - player.deathTime > 2500) endGame('GAMEOVER');
        if (gameState === 'BOSS_DYING' && performance.now() - boss.deathTime > 2500) endGame('VICTORY', boss.reward);
        return;
    }

    if (gameState !== 'PLAYING' && gameState !== 'BOSS') return;

    player.update();
    if (boss) boss.update();

    runThunderLaserCollision();

    let leftMost = canvas.width; let rightMost = 0; let bottomMost = 0; let dropDown = false;
    if (aliens.length > 0) {
        aliens.forEach(a => {
            if (a.x < leftMost) leftMost = a.x; if (a.x + a.width > rightMost) rightMost = a.x + a.width; if (a.y + a.height > bottomMost) bottomMost = a.y + a.height;
        });
        if (rightMost >= canvas.width - 20) { alienGrid.velocityX = -Math.abs(alienGrid.velocityX) * 1.05; dropDown = true; }
        else if (leftMost <= 20) { alienGrid.velocityX = Math.abs(alienGrid.velocityX) * 1.05; dropDown = true; }

        aliens.forEach(a => {
            a.update(alienGrid.velocityX, dropDown ? 30 : 0);
            if (a.y + a.height >= player.y && gameState !== 'PLAYER_DYING') {
                if (player.superShieldActive) {
                    createParticles(a.x + a.width / 2, a.y + a.height / 2, a.color, 15);
                    score += a.points; updateScore();
                    a.markedForDeletion = true;
                } else if (boss && boss.type === 'NULL_CORE') {
                    // In Null Core fight, aliens just disappear at the bottom instead of instakilling
                    createParticles(a.x + a.width / 2, a.y + a.height / 2, a.color, 10);
                    a.markedForDeletion = true;
                } else {
                    player.health = 0; healthBar.style.width = '0%';
                    gameState = 'PLAYER_DYING';
                    player.deathTime = performance.now();
                    createParticles(player.x + player.width / 2, player.y + player.height / 2, '#0ff', 150);
                    createParticles(player.x + player.width / 2, player.y + player.height / 2, '#fff', 80);
                }
            }
        });
        aliens = aliens.filter(a => !a.markedForDeletion);
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i]; p.update();
        if (p.markedForDeletion) { projectiles.splice(i, 1); continue; }
        if (p.isPlayer) {
            for (let j = aliens.length - 1; j >= 0; j--) {
                let a = aliens[j];
                if (checkCollision(p, a)) { createParticles(a.x + a.width / 2, a.y + a.height / 2, a.color, 15); score += a.points; updateScore(); aliens.splice(j, 1); p.markedForDeletion = true; break; }
            }
            if (boss && !p.markedForDeletion && checkCollision(p, boss)) { boss.takeDamage(p.isMissile ? 150 : 25); p.markedForDeletion = true; }

            if (boss && boss.type === 'NULL_CORE' && !p.markedForDeletion) {
                for (let k = projectiles.length - 1; k >= 0; k--) {
                    let ep = projectiles[k];
                    if (!ep.isPlayer && !ep.markedForDeletion && checkCollision(p, ep)) {
                        ep.markedForDeletion = true;
                        createParticles(ep.x, ep.y, ep.color, 5);
                        if (!p.isMissile) { p.markedForDeletion = true; break; }
                    }
                }
            }
        } else {
            if (checkCollision(p, player)) { player.takeDamage(10); p.markedForDeletion = true; }
        }
        if (p.markedForDeletion) projectiles.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) { particles[i].update(); if (particles[i].life <= 0) particles.splice(i, 1); }

    if (aliens.length === 0 && gameState === 'PLAYING') {
        if (currentWave < maxWaves) { currentWave++; spawnWave(currentWave); score += 500; updateScore(); projectiles = []; }
        else { gameState = 'BOSS'; boss = new Boss(currentTargetBoss); score += 1000; updateScore(); projectiles = []; }
    }
}

function drawArenaBackground() {
    if (gameState === 'START_MENU') return;
    if (currentTargetBoss === 'SOLAR') {
        let gradient = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, canvas.width / 2);
        gradient.addColorStop(0, 'rgba(50, 20, 0, 0.4)'); gradient.addColorStop(1, 'rgba(10, 0, 0, 0.8)');
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (currentTargetBoss === 'VOID') {
        ctx.fillStyle = 'rgba(20, 0, 40, 0.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawArenaBackground();
    stars.forEach(s => s.draw());
    if (gameState === 'PLAYING' || gameState === 'BOSS' || gameState === 'PLAYER_DYING' || gameState === 'BOSS_DYING') {
        if (gameState !== 'PLAYER_DYING') player.draw();
        aliens.forEach(a => a.draw());
        if (gameState !== 'BOSS_DYING' && boss) boss.draw();
        projectiles.forEach(p => p.draw()); particles.forEach(p => p.draw());
    }
}

function animate() {
    update(); draw();
    requestAnimationFrame(animate);
}

function updateUI() {
    menuCoins.innerText = globalCoins;
    shopCoins.innerText = globalCoins;
    if (purchasedItems.thunder) { buyThunderBtn.innerText = 'PURCHASED'; buyThunderBtn.disabled = true; buyThunderBtn.classList.add('purchased'); }
    if (purchasedItems.missile) { buyMissileBtn.innerText = 'PURCHASED'; buyMissileBtn.disabled = true; buyMissileBtn.classList.add('purchased'); }
    if (purchasedItems.nova) { buyNovaBtn.innerText = 'PURCHASED'; buyNovaBtn.disabled = true; buyNovaBtn.classList.add('purchased'); }
    if (purchasedItems.superShield) { buySuperShieldBtn.innerText = 'PURCHASED'; buySuperShieldBtn.disabled = true; buySuperShieldBtn.classList.add('purchased'); }
    if (purchasedItems.rapid) { buyRapidBtn.innerText = 'PURCHASED'; buyRapidBtn.disabled = true; buyRapidBtn.classList.add('purchased'); }
    if (purchasedItems.shield) { buyShieldBtn.innerText = 'PURCHASED'; buyShieldBtn.disabled = true; buyShieldBtn.classList.add('purchased'); }

    if (purchasedItems.thunder) { document.getElementById('equip-thunder-btn').classList.remove('hidden'); }
    if (purchasedItems.missile) { document.getElementById('equip-missile-btn').classList.remove('hidden'); }
    if (purchasedItems.nova) { document.getElementById('equip-nova-btn').classList.remove('hidden'); }
    if (purchasedItems.superShield) { document.getElementById('equip-super-shield-btn').classList.remove('hidden'); }
    if (purchasedItems.rapid) { document.getElementById('equip-rapid-btn').classList.remove('hidden'); }
    if (purchasedItems.shield) { document.getElementById('equip-shield-btn').classList.remove('hidden'); }

    let loadoutText = 'Currently Equipped: ';
    loadoutText += equippedWeapon === 'thunder' ? 'Thunder Laser' : (equippedWeapon === 'missile' ? 'Heavy Missile' : 'Basic Blaster');
    loadoutText += ' | ';
    loadoutText += equippedSpecial === 'nova' ? 'Nova Bomb' : (equippedSpecial === 'superShield' ? 'Super Shield' : 'No Special');
    loadoutText += ' | ';
    loadoutText += equippedPassive === 'rapid' ? 'Rapid Engine' : (equippedPassive === 'shield' ? 'Energy Shield' : 'No Passive');

    let ld = document.getElementById('current-loadout');
    if (ld) ld.innerText = loadoutText;

    // Update Galaxy UI
    if (defeatedBosses.LUNAR && defeatedBosses.SOLAR && defeatedBosses.VOID) {
        document.getElementById('galaxy-2').classList.remove('locked');
        let lText = document.querySelector('#galaxy-2 .lock-text');
        if (lText) lText.style.display = 'none';
        document.querySelectorAll('#galaxy-2 .boss-btn').forEach(b => b.disabled = false);
    }
    if (defeatedBosses.MANTIS && defeatedBosses.WORM && defeatedBosses.OVERLORD) {
        document.getElementById('galaxy-3').classList.remove('locked');
        let lText = document.querySelector('#galaxy-3 .lock-text');
        if (lText) lText.style.display = 'none';
        document.querySelectorAll('#galaxy-3 .boss-btn').forEach(b => b.disabled = false);
    }
    document.querySelectorAll('.boss-btn').forEach(btn => {
        let bType = btn.getAttribute('data-boss');
        if (defeatedBosses[bType]) btn.classList.add('defeated');
    });
}

function switchScreen(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    updateUI();
    screen.classList.remove('hidden');
}

// Event Listeners
const introScreen = document.getElementById('intro-screen');
const storyImage = document.getElementById('story-image');
const storyTextDisplay = document.getElementById('story-text-display');
const storySlides = [
    { text: "In the year 3042, the Orion Sector was at peace...", img: "story1.png" },
    { text: "Until the Cosmic Invaders arrived.", img: "story2.png" },
    { text: "You are the last interceptor pilot of the Nebula Fleet.", img: "story3.png" },
    { text: "Defeat their legions. Hunt down their Bosses. Save the galaxy!", img: "story4.png" }
];
let currentStorySlide = 0;

function updateStorySlide() {
    storyImage.style.opacity = 0;
    setTimeout(() => {
        storyImage.src = storySlides[currentStorySlide].img;
        storyTextDisplay.innerText = storySlides[currentStorySlide].text;
        storyImage.style.opacity = 1;
    }, 150);
}
updateStorySlide();

document.getElementById('next-story-btn').addEventListener('click', () => {
    currentStorySlide++;
    if (currentStorySlide >= storySlides.length) {
        gameState = 'START_MENU';
        switchScreen(startScreen);
    } else {
        updateStorySlide();
    }
});

document.getElementById('skip-intro-btn').addEventListener('click', () => {
    gameState = 'START_MENU';
    switchScreen(startScreen);
});
document.getElementById('open-boss-select-btn').addEventListener('click', () => switchScreen(bossSelectScreen));
document.getElementById('open-shop-btn').addEventListener('click', () => switchScreen(shopScreen));
document.getElementById('open-armory-btn').addEventListener('click', () => switchScreen(armoryScreen));

document.querySelectorAll('.return-btn').forEach(btn => btn.addEventListener('click', () => switchScreen(startScreen)));
document.querySelectorAll('.menu-nav').forEach(btn => btn.addEventListener('click', () => {
    gameState = 'START_MENU'; switchScreen(startScreen);
}));

document.querySelectorAll('.boss-btn').forEach(btn => btn.addEventListener('click', (e) => {
    currentTargetBoss = btn.getAttribute('data-boss');
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    initGame();
}));

buyThunderBtn.addEventListener('click', () => {
    if (globalCoins >= 3 && !purchasedItems.thunder) { globalCoins -= 3; purchasedItems.thunder = true; updateUI(); alert("Purchased Thunder Laser! Equip it in the Armory."); } else if (!purchasedItems.thunder) { alert("Not enough coins!"); }
});
buyMissileBtn.addEventListener('click', () => {
    if (globalCoins >= 15 && !purchasedItems.missile) { globalCoins -= 15; purchasedItems.missile = true; updateUI(); alert("Purchased Heavy Missile! Equip it in the Armory."); } else if (!purchasedItems.missile) { alert("Not enough coins!"); }
});
buyNovaBtn.addEventListener('click', () => {
    if (globalCoins >= 5 && !purchasedItems.nova) { globalCoins -= 5; purchasedItems.nova = true; updateUI(); alert("Purchased Nova Bomb! Equip it in the Armory."); } else if (!purchasedItems.nova) { alert("Not enough coins!"); }
});
buySuperShieldBtn.addEventListener('click', () => {
    if (globalCoins >= 0 && !purchasedItems.superShield) { purchasedItems.superShield = true; updateUI(); alert("Purchased Super Shield! Equip it in the Armory."); }
});
buyRapidBtn.addEventListener('click', () => {
    if (globalCoins >= 8 && !purchasedItems.rapid) { globalCoins -= 8; purchasedItems.rapid = true; updateUI(); alert("Purchased Rapid Engine!"); } else if (!purchasedItems.rapid) { alert("Not enough coins!"); }
});
buyShieldBtn.addEventListener('click', () => {
    if (globalCoins >= 10 && !purchasedItems.shield) { globalCoins -= 10; purchasedItems.shield = true; updateUI(); alert("Purchased Energy Shield!"); } else if (!purchasedItems.shield) { alert("Not enough coins!"); }
});

document.getElementById('equip-default-btn').addEventListener('click', () => { equippedWeapon = 'default'; updateUI(); });
document.getElementById('equip-thunder-btn').addEventListener('click', () => { equippedWeapon = 'thunder'; updateUI(); });
document.getElementById('equip-missile-btn').addEventListener('click', () => { equippedWeapon = 'missile'; updateUI(); });
document.getElementById('equip-none-btn').addEventListener('click', () => { equippedSpecial = 'none'; updateUI(); });
document.getElementById('equip-nova-btn').addEventListener('click', () => { equippedSpecial = 'nova'; updateUI(); });
document.getElementById('equip-super-shield-btn').addEventListener('click', () => { equippedSpecial = 'superShield'; updateUI(); });
document.getElementById('equip-passivenone-btn').addEventListener('click', () => { equippedPassive = 'none'; updateUI(); });
document.getElementById('equip-rapid-btn').addEventListener('click', () => { equippedPassive = 'rapid'; updateUI(); });
document.getElementById('equip-shield-btn').addEventListener('click', () => { equippedPassive = 'shield'; updateUI(); });

requestAnimationFrame(animate);
