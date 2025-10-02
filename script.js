// Game State Management
class GameState {
    constructor() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPlaying = false;
        this.isGameOver = false;
        this.alienSpeed = 4;
        this.laserSpeed = 8;
        this.alienSpawnRate = 2000;
        this.maxAliens = 5;
        this.activeAliens = 0;
        this.activeLasers = 0;
        this.gameArea = null;
        this.player = null;
        this.intervals = [];
        this.lastTime = 0;
        this.fps = 60;
        this.frameInterval = 1000 / this.fps;
        this.animationId = null;
    }

    reset() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.isPlaying = false;
        this.isGameOver = false;
        this.alienSpeed = 4;
        this.laserSpeed = 8;
        this.alienSpawnRate = 2000;
        this.maxAliens = 5;
        this.activeAliens = 0;
        this.activeLasers = 0;
        this.clearIntervals();
    }

    clearIntervals() {
        this.intervals.forEach(interval => clearInterval(interval));
        this.intervals = [];
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
    }

    levelUp() {
        this.level++;
        this.alienSpeed = Math.min(this.alienSpeed + 0.5, 8);
        this.alienSpawnRate = Math.max(this.alienSpawnRate - 200, 800);
        this.maxAliens = Math.min(this.maxAliens + 1, 8);
    }
}

// Initialize game
const gameState = new GameState();
const yourShip = document.querySelector('.player-shooter');
const playArea = document.querySelector('#main-play-area');
const aliensImg = ['img/monster-1.png', 'img/monster-2.png', 'img/monster-3.png'];
const instructionsText = document.querySelector('.game-instructions');
const startButton = document.querySelector('.start-button');
const gameUI = document.querySelector('.game-ui');
const touchControls = document.querySelector('.touch-controls');
const gameOverScreen = document.querySelector('.game-over-screen');
const restartButton = document.querySelector('.restart-button');

// Initialize game state
gameState.gameArea = playArea;
gameState.player = yourShip;

// Responsive game area dimensions
function getGameDimensions() {
    return {
        width: window.innerWidth,
        height: window.innerHeight,
        maxX: window.innerWidth - 70, // ship width
        maxY: window.innerHeight - 60  // ship height
    };
}

// Enhanced ship movement with smooth animation
function moveUp() {
    if (!gameState.isPlaying) return;
    
    const dimensions = getGameDimensions();
    let topPosition = parseInt(window.getComputedStyle(yourShip).getPropertyValue('top'));
    const newPosition = Math.max(0, topPosition - 50);
    yourShip.style.top = `${newPosition}px`;
}

function moveDown() {
    if (!gameState.isPlaying) return;
    
    const dimensions = getGameDimensions();
    let topPosition = parseInt(window.getComputedStyle(yourShip).getPropertyValue('top'));
    const newPosition = Math.min(dimensions.maxY, topPosition + 50);
    yourShip.style.top = `${newPosition}px`;
}


// Enhanced alien system
function createAliens() {
    if (!gameState.isPlaying || gameState.activeAliens >= gameState.maxAliens) return;
    
    const newAlien = document.createElement('img');
    const alienSprite = aliensImg[Math.floor(Math.random() * aliensImg.length)];
    newAlien.src = alienSprite;
    newAlien.classList.add('alien');
    newAlien.classList.add('alien-transition');
    
    const dimensions = getGameDimensions();
    newAlien.style.left = `${dimensions.width}px`;
    newAlien.style.top = `${Math.floor(Math.random() * (dimensions.height - 60))}px`;
    
    playArea.appendChild(newAlien);
    gameState.activeAliens++;
    moveAlien(newAlien);
}

function moveAlien(alien) {
    const alienInterval = setInterval(() => {
        if (!gameState.isPlaying) {
            clearInterval(alienInterval);
            return;
        }

        const xPosition = parseInt(window.getComputedStyle(alien).getPropertyValue('left'));
        
        if (xPosition <= 0) {
            if (Array.from(alien.classList).includes('dead-alien')) {
                alien.remove();
            } else {
                // Alien reached the player
                gameState.lives--;
                gameState.activeAliens--;
                gameState.updateUI();
                
                if (gameState.lives <= 0) {
                    gameOver();
                } else {
                    // Flash effect when hit
                    yourShip.style.filter = 'brightness(2)';
                    setTimeout(() => {
                        yourShip.style.filter = 'none';
                    }, 200);
                }
                alien.remove();
            }
            clearInterval(alienInterval);
        } else {
            alien.style.left = `${xPosition - gameState.alienSpeed}px`;
        }
    }, 16); // ~60fps
}

// Enhanced collision detection
function checkLaserCollision(laser, alien) {
    const laserRect = laser.getBoundingClientRect();
    const alienRect = alien.getBoundingClientRect();
    
    return !(laserRect.right < alienRect.left || 
             laserRect.left > alienRect.right || 
             laserRect.bottom < alienRect.top || 
             laserRect.top > alienRect.bottom);
}

// Touch controls for mobile
function setupTouchControls() {
    const upBtn = document.getElementById('up-btn');
    const downBtn = document.getElementById('down-btn');
    const shootBtn = document.getElementById('shoot-btn');

    upBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        moveUp();
    });

    downBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        moveDown();
    });

    shootBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        fireLaser();
    });

    // Prevent default touch behaviors
    [upBtn, downBtn, shootBtn].forEach(btn => {
        btn.addEventListener('touchend', (e) => e.preventDefault());
        btn.addEventListener('touchmove', (e) => e.preventDefault());
    });
}

// Keyboard controls
function flyShip(event) {
    if (!gameState.isPlaying) return;
    
    switch(event.key) {
        case 'ArrowUp':
            event.preventDefault();
            moveUp();
            break;
        case 'ArrowDown':
            event.preventDefault();
            moveDown();
            break;
        case ' ':
            event.preventDefault();
            fireLaser();
            break;
    }
}

// Game control functions
function startGame() {
    gameState.reset();
    gameState.isPlaying = true;
    
    // Hide start screen, show game UI
    startButton.style.display = 'none';
    instructionsText.style.display = 'none';
    gameUI.style.display = 'block';
    gameOverScreen.style.display = 'none';
    
    // Show touch controls on mobile
    if (window.innerWidth <= 768) {
        touchControls.style.display = 'flex';
    }
    
    // Reset player position
    yourShip.style.top = '50%';
    yourShip.style.left = '20px';
    
    // Start game loop
    window.addEventListener('keydown', flyShip);
    
    // Alien spawn interval
    const alienSpawnInterval = setInterval(() => {
        if (gameState.isPlaying) {
            createAliens();
        }
    }, gameState.alienSpawnRate);
    
    gameState.intervals.push(alienSpawnInterval);
    gameState.updateUI();
}


function restartGame() {
    gameOverScreen.style.display = 'none';
    startButton.style.display = 'block';
    instructionsText.style.display = 'block';
    gameState.reset();
}

// Event listeners
startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', restartGame);

// Setup touch controls
setupTouchControls();

// Prevent context menu on long press (mobile)
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Handle window resize
window.addEventListener('resize', () => {
    if (gameState.isPlaying && window.innerWidth <= 768) {
        touchControls.style.display = 'flex';
    } else if (gameState.isPlaying && window.innerWidth > 768) {
        touchControls.style.display = 'none';
    }
});

// Performance optimization: Object pooling for lasers and aliens
class ObjectPool {
    constructor(createFn, resetFn, initialSize = 10) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.pool = [];
        this.active = [];
        
        // Pre-create objects
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(this.createFn());
        }
    }
    
    get() {
        let obj = this.pool.pop();
        if (!obj) {
            obj = this.createFn();
        }
        this.active.push(obj);
        return obj;
    }
    
    release(obj) {
        const index = this.active.indexOf(obj);
        if (index > -1) {
            this.active.splice(index, 1);
            this.resetFn(obj);
            this.pool.push(obj);
        }
    }
    
    releaseAll() {
        this.active.forEach(obj => {
            this.resetFn(obj);
            this.pool.push(obj);
        });
        this.active = [];
    }
}

// Create object pools
const laserPool = new ObjectPool(
    () => {
        const laser = document.createElement('img');
        laser.src = 'img/shoot1.png';
        laser.classList.add('laser');
        laser.style.display = 'none';
        return laser;
    },
    (laser) => {
        laser.style.display = 'none';
        laser.style.left = '0px';
        laser.style.top = '0px';
        if (laser.parentNode) {
            laser.parentNode.removeChild(laser);
        }
    }
);

// Enhanced laser system with object pooling
function fireLaser() {
    if (!gameState.isPlaying || gameState.activeLasers >= 3) return;
    
    const laser = laserPool.get();
    const xPosition = parseInt(window.getComputedStyle(yourShip).getPropertyValue('left'));
    const yPosition = parseInt(window.getComputedStyle(yourShip).getPropertyValue('top'));
    
    laser.style.left = `${xPosition + 35}px`;
    laser.style.top = `${yPosition + 15}px`;
    laser.style.display = 'block';
    
    playArea.appendChild(laser);
    gameState.activeLasers++;
    moveLaser(laser);
}

function moveLaser(laser) {
    const laserInterval = setInterval(() => {
        if (!gameState.isPlaying) {
            clearInterval(laserInterval);
            return;
        }

        const xPosition = parseInt(laser.style.left);
        const aliens = document.querySelectorAll('.alien');

        // Check collisions
        aliens.forEach((alien) => {
            if (checkLaserCollision(laser, alien)) {
                alien.src = 'img/explosion.png';
                alien.classList.remove('alien');
                alien.classList.add('dead-alien');
                gameState.score += 10;
                gameState.activeAliens--;
                gameState.updateUI();
                
                // Check for level up
                if (gameState.score > 0 && gameState.score % 100 === 0) {
                    gameState.levelUp();
                    gameState.updateUI();
                }
                
                // Remove alien after explosion
                setTimeout(() => {
                    if (alien.parentNode) {
                        alien.remove();
                    }
                }, 500);
            }
        });

        const dimensions = getGameDimensions();
        if (xPosition >= dimensions.width) {
            laserPool.release(laser);
            gameState.activeLasers--;
            clearInterval(laserInterval);
        } else {
            laser.style.left = `${xPosition + gameState.laserSpeed}px`;
        }
    }, 16); // ~60fps
}

// Add particle effect for explosions
function createExplosion(x, y) {
    const explosion = document.createElement('div');
    explosion.style.position = 'absolute';
    explosion.style.left = `${x}px`;
    explosion.style.top = `${y}px`;
    explosion.style.width = '20px';
    explosion.style.height = '20px';
    explosion.style.background = 'radial-gradient(circle, #ff0000, #ffff00, transparent)';
    explosion.style.borderRadius = '50%';
    explosion.style.animation = 'explode 0.5s ease-out forwards';
    explosion.style.pointerEvents = 'none';
    explosion.style.zIndex = '15';
    
    playArea.appendChild(explosion);
    
    setTimeout(() => {
        if (explosion.parentNode) {
            explosion.remove();
        }
    }, 500);
}

// Add CSS animation for explosion
const style = document.createElement('style');
style.textContent = `
    @keyframes explode {
        0% {
            transform: scale(0);
            opacity: 1;
        }
        100% {
            transform: scale(3);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize game
gameState.updateUI();

// Add high score persistence
function saveHighScore(score) {
    const highScore = localStorage.getItem('spaceWarHighScore') || 0;
    if (score > highScore) {
        localStorage.setItem('spaceWarHighScore', score);
        return true;
    }
    return false;
}

function getHighScore() {
    return localStorage.getItem('spaceWarHighScore') || 0;
}

// Update game over screen to show high score
function gameOver() {
    gameState.isPlaying = false;
    gameState.isGameOver = true;
    
    // Check for new high score
    const isNewHighScore = saveHighScore(gameState.score);
    const highScore = getHighScore();
    
    // Remove event listeners
    window.removeEventListener('keydown', flyShip);
    
    // Clear all intervals
    gameState.clearIntervals();
    
    // Remove all game objects
    const aliens = document.querySelectorAll('.alien, .dead-alien');
    aliens.forEach(alien => alien.remove());
    
    const lasers = document.querySelectorAll('.laser');
    lasers.forEach(laser => laser.remove());
    
    // Release all pooled objects
    laserPool.releaseAll();
    
    // Hide game UI, show game over screen
    gameUI.style.display = 'none';
    touchControls.style.display = 'none';
    
    // Show final score and high score
    document.getElementById('final-score').textContent = gameState.score;
    const gameOverTitle = document.querySelector('.game-over-screen h1');
    if (isNewHighScore) {
        gameOverTitle.textContent = 'NEW HIGH SCORE!';
        gameOverTitle.style.color = '#00ff00';
    } else {
        gameOverTitle.textContent = 'GAME OVER';
        gameOverTitle.style.color = '#ff0000';
    }
    
    // Add high score display
    let highScoreElement = document.querySelector('.high-score');
    if (!highScoreElement) {
        highScoreElement = document.createElement('div');
        highScoreElement.className = 'high-score';
        highScoreElement.style.color = '#ffff00';
        highScoreElement.style.fontSize = '1.2rem';
        highScoreElement.style.marginBottom = '20px';
        document.querySelector('.game-over-screen h2').after(highScoreElement);
    }
    highScoreElement.textContent = `High Score: ${highScore}`;
    
    gameOverScreen.style.display = 'flex';
}