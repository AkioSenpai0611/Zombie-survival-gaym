const player = document.getElementById('player');
const gameContainer = document.getElementById('game-container');
const gun = document.getElementById('gun');

const playerHealthDisplay = document.getElementById('player-health');
const playerMoneyDisplay = document.getElementById('player-money');
const gameOverScreen = document.getElementById('game-over-screen');
const startMenu = document.getElementById('start-menu');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');

const waveNotification = document.getElementById('wave-notification');
const shopContainer = document.getElementById('shop-container');
const weaponDisplay = document.getElementById('weapon-display');

const containerWidth = 800;
const containerHeight = 600;

const playerWidth = 30;
const playerHeight = 30;

let x;
let y;

// --- Game Stats ---
let playerSpeed;
let playerHealth;
let money;
let isGameOver;
let gameState = 'menu';

// Shop Upgrades
const maxLevel = 5;
let speedLevel;
let damageLevel;
let fireRateLevel;

let speedCost;
let damageCost;
let fireRateCost;

// Game State
const pressedKeys = {};
let bullets = [];
const bulletSpeed = 10;
let lastFired = 0;
let canTakeDamage = true;
const damageCooldown = 200;

// Zombie & Wave Variables
const zombies = [];
let currentWave;
let zombieSpawnInterval;
const waveDuration = 60000;
let spawnTimer;
let waveTimer;

// --- Weapon System ---
let currentWeapon;
const baseWeaponStats = {
    'basic': { name: 'Basic Gun', damage: 1, fireRate: 1000, bulletClass: 'bullet' },
    'rapid': { name: 'Rapid Gun', damage: 1, fireRate: 100, bulletClass: 'rapid-bullet' },
    'sniper': { name: 'Sniper', damage: 20, fireRate: 2000, bulletClass: 'sniper-bullet' }
};
let playerWeapon;

function updatePlayerWeapon(weaponType) {
    currentWeapon = weaponType;
    let weapon = baseWeaponStats[weaponType];
    
    weapon.damage = baseWeaponStats[weaponType].damage + (damageLevel - 1);
    weapon.fireRate = Math.max(100, baseWeaponStats[weaponType].fireRate - ((fireRateLevel - 1) * 150));
    
    playerWeapon = weapon;
    weaponDisplay.innerText = `Current Weapon: ${playerWeapon.name}`;
}

document.addEventListener('keydown', (e) => {
    if (gameState !== 'playing') return;
    pressedKeys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === 'e') {
        shopContainer.classList.toggle('hidden');
    }
});

document.addEventListener('keyup', (e) => {
    if (gameState !== 'playing') return;
    pressedKeys[e.key.toLowerCase()] = false;
});

let mouseX = 0;
let mouseY = 0;

gameContainer.addEventListener('mousemove', (e) => {
    if (gameState !== 'playing') return;
    const rect = gameContainer.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

gameContainer.addEventListener('mousedown', () => {
    if (gameState !== 'playing' || !shopContainer.classList.contains('hidden')) return;
    const currentTime = Date.now();
    if (currentTime - lastFired > playerWeapon.fireRate) {
        shootBullet();
        lastFired = currentTime;
    }
});

// --- Menu Functions ---
function startGame() {
    startMenu.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');

    // Reset all game variables to their initial state
    x = (containerWidth / 2);
    y = (containerHeight / 2);
    playerSpeed = 3;
    playerHealth = 100;
    money = 0;
    isGameOver = false;
    currentWave = 0;
    zombieSpawnInterval = 5000;
    
    speedLevel = 1;
    damageLevel = 1;
    fireRateLevel = 1;
    speedCost = 10;
    damageCost = 15;
    fireRateCost = 20;

    bullets.forEach(bullet => bullet.remove());
    bullets = [];
    zombies.forEach(zombie => zombie.remove());
    zombies.length = 0;

    for (const key in pressedKeys) {
        delete pressedKeys[key];
    }

    updateHUD();
    updatePlayerWeapon('basic');

    gameState = 'playing';
    startWave(1);
}

function restartGame() {
    startGame();
}

startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', restartGame);


// --- Shop Upgrade Functions ---
function upgradeSpeed() {
    if (speedLevel < maxLevel && money >= speedCost) {
        money -= speedCost;
        speedLevel++;
        playerSpeed += 0.5;
        speedCost = Math.floor(speedCost * 1.5);
        updateHUD();
        document.getElementById('speed-level').innerText = speedLevel;
        document.getElementById('speed-cost').innerText = `$${speedCost}`;
        if (speedLevel === maxLevel) {
            document.getElementById('speed-button').innerText = 'MAX';
            document.getElementById('speed-button').classList.add('disabled');
        }
    }
}

function upgradeDamage() {
    if (damageLevel < maxLevel && money >= damageCost) {
        money -= damageCost;
        damageLevel++;
        damageCost = Math.floor(damageCost * 1.5);
        updateHUD();
        document.getElementById('damage-level').innerText = damageLevel;
        document.getElementById('damage-cost').innerText = `$${damageCost}`;
        updatePlayerWeapon(currentWeapon);
        if (damageLevel === maxLevel) {
            document.getElementById('damage-button').innerText = 'MAX';
            document.getElementById('damage-button').classList.add('disabled');
        }
    }
}

function upgradeFireRate() {
    if (fireRateLevel < maxLevel && money >= fireRateCost) {
        money -= fireRateCost;
        fireRateLevel++;
        fireRateCost = Math.floor(fireRateCost * 1.5);
        updateHUD();
        document.getElementById('fire-rate-level').innerText = fireRateLevel;
        document.getElementById('fire-rate-cost').innerText = `$${fireRateCost}`;
        updatePlayerWeapon(currentWeapon);
        if (fireRateLevel === maxLevel) {
            document.getElementById('fire-rate-button').innerText = 'MAX';
            document.getElementById('fire-rate-button').classList.add('disabled');
        }
    }
}

function updateHUD() {
    playerHealthDisplay.innerText = `Health: ${playerHealth}`;
    playerMoneyDisplay.innerText = `Money: $${money}`;
}

// Helper function to get bullet size reliably
function getBulletSize(bulletClass) {
    if (bulletClass === 'grenade') {
        return 16; 
    }
    return 8;
}

function shootBullet() {
    const playerCenterX = x;
    const playerCenterY = y;

    const dx = mouseX - playerCenterX;
    const dy = mouseY - playerCenterY;
    const angle = Math.atan2(dy, dx);
    
    const bullet = document.createElement('div');
    bullet.classList.add(playerWeapon.bulletClass);
    gameContainer.appendChild(bullet);

    const gunRadius = 25; 
    const bulletX = playerCenterX + Math.cos(angle) * gunRadius;
    const bulletY = playerCenterY + Math.sin(angle) * gunRadius;

    const bulletSize = getBulletSize(playerWeapon.bulletClass);

    bullet.x = bulletX - bulletSize / 2;
    bullet.y = bulletY - bulletSize / 2;

    bullet.style.left = `${bullet.x}px`;
    bullet.style.top = `${bullet.y}px`;

    bullet.vx = Math.cos(angle) * bulletSpeed;
    bullet.vy = Math.sin(angle) * bulletSpeed;
    bullet.damage = playerWeapon.damage;
    
    bullets.push(bullet);
}

function createZombie(speed, health, damage, zombieClass) {
    const zombie = document.createElement('div');
    gameContainer.appendChild(zombie);
    zombie.classList.add('zombie', zombieClass);
    
    let startX, startY;
    const zombieSize = 25; // Assuming zombie's size for now
    const minSpawnDistance = 200;

    let validSpawn = false;
    while (!validSpawn) {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
            startX = Math.random() * containerWidth;
            startY = -zombieSize;
        } else if (edge === 1) {
            startX = containerWidth + zombieSize;
            startY = Math.random() * containerHeight;
        } else if (edge === 2) {
            startX = Math.random() * containerWidth;
            startY = containerHeight + zombieSize;
        } else {
            startX = -zombieSize;
            startY = Math.random() * containerHeight;
        }

        const distance = Math.sqrt(
            Math.pow(startX - x, 2) + Math.pow(startY - y, 2)
        );

        if (distance > minSpawnDistance) {
            validSpawn = true;
        }
    }

    zombie.x = startX;
    zombie.y = startY;
    zombie.speed = speed;
    zombie.health = health;
    zombie.damage = damage;
    zombies.push(zombie);
}

function spawnZombies() {
    createZombie(1, 3, 10, 'zombie-normal');

    if (Math.random() < 0.6) {
        createZombie(1.5, 1, 5, 'zombie-speedy');
    }

    if (Math.random() < 0.10) {
        createZombie(0.5, 5, 30, 'zombie-buff');
    }
}

function startWave(wave) {
    if (isGameOver) return;
    currentWave = wave;
    
    waveNotification.querySelector('h1').innerText = `Wave ${currentWave}`;
    waveNotification.querySelector('p').innerText = 'Prepare for battle!';
    waveNotification.classList.remove('hidden');

    updatePlayerWeapon('basic');

    setTimeout(() => {
        waveNotification.classList.add('hidden');
    }, 3000);

    if (currentWave > 1) {
        zombieSpawnInterval *= 0.9875;
        zombieSpawnInterval = Math.max(500, zombieSpawnInterval);
    }

    spawnTimer = setInterval(spawnZombies, zombieSpawnInterval);
    waveTimer = setTimeout(endWave, waveDuration);
}

function endWave() {
    if (isGameOver) return;
    clearInterval(spawnTimer);
    
    waveNotification.querySelector('h1').innerText = `Wave ${currentWave} Complete!`;
    waveNotification.querySelector('p').innerText = 'A brief moment of peace...';
    waveNotification.classList.remove('hidden');

    zombies.forEach(zombie => zombie.remove());
    zombies.length = 0;
    
    setTimeout(() => {
        if (!isGameOver) {
            waveNotification.classList.add('hidden');
            startWave(currentWave + 1);
        }
    }, 5000);
}

function checkCollision(rect1, rect2) {
    const rect1Width = rect1.width || rect1.offsetWidth;
    const rect1Height = rect1.height || rect1.offsetHeight;
    const rect2Width = rect2.width || rect2.offsetWidth;
    const rect2Height = rect2.height || rect2.offsetHeight;
    
    return rect1.x < rect2.x + rect2Width &&
           rect1.x + rect1Width > rect2.x &&
           rect1.y < rect2.y + rect2Height &&
           rect1.y + rect1Height > rect2.y;
}

function gameOver() {
    isGameOver = true;
    gameState = 'gameOver';
    clearInterval(spawnTimer);
    clearTimeout(waveTimer);

    zombies.forEach(zombie => zombie.remove());
    bullets.forEach(bullet => bullet.remove());
    zombies.length = 0;
    bullets.length = 0;

    gameOverScreen.classList.remove('hidden');
    document.getElementById('score').innerText = `${currentWave}`;
    
    shopContainer.classList.add('hidden');
    gameContainer.classList.add('hidden');
}

function gameLoop() {
    if (gameState !== 'playing') {
        requestAnimationFrame(gameLoop);
        return;
    }

    let newX = x;
    let newY = y;

    if (pressedKeys['w']) newY -= playerSpeed;
    if (pressedKeys['s']) newY += playerSpeed;
    if (pressedKeys['a']) newX -= playerSpeed;
    if (pressedKeys['d']) newX += playerSpeed;

    if (newX < (playerWidth / 2)) newX = (playerWidth / 2);
    if (newX > containerWidth - (playerWidth / 2)) newX = containerWidth - (playerWidth / 2);
    if (newY < (playerHeight / 2)) newY = (playerHeight / 2);
    if (newY > containerHeight - (playerHeight / 2)) newY = containerHeight - (playerHeight / 2);

    x = newX;
    y = newY;
    
    player.style.left = `${x}px`;
    player.style.top = `${y}px`;

    // Set gun's position to match the player
    gun.style.left = `${x}px`;
    gun.style.top = `${y}px`;

    const dx = mouseX - x;
    const dy = mouseY - y;
    const angleRadians = Math.atan2(dy, dx);
    const angleDegrees = angleRadians * 180 / Math.PI;

    const gunRadius = 25;
    let transformString = `rotate(${angleDegrees}deg) translateX(${gunRadius}px)`;

    if (angleDegrees > 90 || angleDegrees < -90) {
        transformString += ` scaleY(-1)`;
    }
    gun.style.transform = transformString;

    // --- Unified Collision & Update Logic ---
    const bulletsToRemove = new Set();
    const zombiesToRemove = new Set();
    
    for (let i = zombies.length - 1; i >= 0; i--) {
        const zombie = zombies[i];
        
        // 1. Move zombies
        const angle = Math.atan2(y - zombie.y, x - zombie.x);
        zombie.x += Math.cos(angle) * zombie.speed;
        zombie.y += Math.sin(angle) * zombie.speed;
        zombie.style.left = `${zombie.x}px`;
        zombie.style.top = `${zombie.y}px`;
        
        // 2. Check for player collision
        if (canTakeDamage) {
            const playerRect = { x: x, y: y, width: playerWidth, height: playerHeight };
            const zombieRect = { x: zombie.x, y: zombie.y, width: zombie.offsetWidth, height: zombie.offsetHeight };

            if (checkCollision(playerRect, zombieRect)) {
                playerHealth -= zombie.damage;
                updateHUD();
                canTakeDamage = false;
                setTimeout(() => canTakeDamage = true, damageCooldown);
                
                if (playerHealth <= 0) {
                    gameOver();
                }
            }
        }

        // 3. Check for bullet collision
        for (let j = bullets.length - 1; j >= 0; j--) {
            const bullet = bullets[j];
            const bulletRect = { x: bullet.x, y: bullet.y, width: bullet.offsetWidth, height: bullet.offsetHeight };
            const zombieRect = { x: zombie.x, y: zombie.y, width: zombie.offsetWidth, height: zombie.offsetHeight };

            if (checkCollision(bulletRect, zombieRect)) {
                zombie.health -= bullet.damage;
                bulletsToRemove.add(bullet);
                if (zombie.health <= 0) {
                    zombiesToRemove.add(zombie);
                    money += 5;
                    updateHUD();
                }
            }
        }
    }
    
    // Clean up zombies
    zombiesToRemove.forEach(zombie => zombie.remove());
    bulletsToRemove.forEach(bullet => bullet.remove());
    bullets = bullets.filter(b => !bulletsToRemove.has(b));
    zombies.splice(0, zombies.length, ...zombies.filter(z => !zombiesToRemove.has(z)));

    // 4. Update and remove bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        const bulletClass = bullet.classList.contains('bullet') ? 'bullet' : 'basic';
        const bulletSize = getBulletSize(bulletClass);

        bullet.style.left = `${bullet.x - (bulletSize / 2)}px`;
        bullet.style.top = `${bullet.y - (bulletSize / 2)}px`;

        if (bullet.x < -10 || bullet.x > containerWidth || bullet.y < -10 || bullet.y > containerHeight) {
            bullet.remove();
            bullets.splice(i, 1);
        }
    }

    requestAnimationFrame(gameLoop);
}

// Start the main game loop
requestAnimationFrame(gameLoop);