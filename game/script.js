// DOM Elements
const startBtn = document.getElementById("start-btn");
const canvas = document.getElementById("canvas");
const startScreen = document.getElementById("start-screen");
const checkpointScreen = document.getElementById("checkpoint-screen");
const checkpointMessage = document.getElementById("checkpoint-message");
const gameUI = document.getElementById("game-ui");
const victoryScreen = document.getElementById("victory-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const restartBtn = document.getElementById("restart-btn");
const gameOverRestartBtn = document.getElementById("game-over-restart-btn");
const loadingOverlay = document.getElementById("loading-overlay");
const loadingSubtitle = document.getElementById("loading-subtitle");

// Canvas setup
const ctx = canvas.getContext("2d");
canvas.width = innerWidth;
canvas.height = innerHeight;

// Game variables
const gravity = 0.5;
let isCheckpointCollisionDetectionActive = true;
let gameScore = 0;
let checkpointsReached = 0;
let gameStarted = false;

// UI Elements
const scoreElement = document.getElementById("score");
const checkpointsElement = document.getElementById("checkpoints");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const finalScoreElement = document.getElementById("final-score");
const finalCheckpointsElement = document.getElementById("final-checkpoints");
const gameOverScoreElement = document.getElementById("game-over-score");
const gameOverCheckpointsElement = document.getElementById("game-over-checkpoints");

const proportionalSize = (size) => {
  return innerHeight < 500 ? Math.ceil((size / 500) * innerHeight) : size;
}

class Player {
  constructor() {
    this.position = {
      x: proportionalSize(10),
      y: proportionalSize(400),
    };
    this.velocity = {
      x: 0,
      y: 0,
    };
    this.width = proportionalSize(40);
    this.height = proportionalSize(40);
    this.isJumping = false;
    this.facingRight = true;
    this.animationFrame = 0;
    this.animationSpeed = 0.2;
  }
  
  draw() {
    // Player shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(this.position.x + 2, this.position.y + this.height - 2, this.width, 4);
    
    // Player body with gradient
    const gradient = ctx.createLinearGradient(
      this.position.x, this.position.y,
      this.position.x, this.position.y + this.height
    );
    gradient.addColorStop(0, "#4facfe");
    gradient.addColorStop(0.5, "#00f2fe");
    gradient.addColorStop(1, "#667eea");
    
    ctx.fillStyle = gradient;
    ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
    
    // Player face
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(this.position.x + 8, this.position.y + 8, 6, 6);
    ctx.fillRect(this.position.x + 26, this.position.y + 8, 6, 6);
    
    // Player eyes
    ctx.fillStyle = "#000000";
    ctx.fillRect(this.position.x + 10, this.position.y + 10, 2, 2);
    ctx.fillRect(this.position.x + 28, this.position.y + 10, 2, 2);
    
    // Player mouth
    ctx.fillStyle = "#ff6b6b";
    ctx.fillRect(this.position.x + 15, this.position.y + 20, 10, 3);
    
    // Player arms (animated)
    const armOffset = Math.sin(this.animationFrame) * 2;
    ctx.fillStyle = gradient;
    ctx.fillRect(this.position.x - 4, this.position.y + 10 + armOffset, 6, 20);
    ctx.fillRect(this.position.x + this.width - 2, this.position.y + 10 - armOffset, 6, 20);
    
    // Player legs (animated)
    const legOffset = Math.sin(this.animationFrame * 1.5) * 1;
    ctx.fillStyle = gradient;
    ctx.fillRect(this.position.x + 8, this.position.y + this.height - 2, 8, 15 + legOffset);
    ctx.fillRect(this.position.x + 24, this.position.y + this.height - 2, 8, 15 - legOffset);
    
    // Update animation
    this.animationFrame += this.animationSpeed;
  }
  
  update() {
    this.draw();
    this.position.x += this.velocity.x;
    this.position.y += this.velocity.y;

    if (this.position.y + this.height + this.velocity.y <= canvas.height) {
      if (this.position.y < 0) {
        this.position.y = 0;
        this.velocity.y = gravity;
      }
      this.velocity.y += gravity;
    } else {
      this.velocity.y = 0;
    }

    if (this.position.x < this.width) {
      this.position.x = this.width;
    }

    if (this.position.x >= canvas.width - this.width * 2) {
      this.position.x = canvas.width - this.width * 2;
    }
  }
}

class Platform {
  constructor(x, y) {
    this.position = {
      x,
      y,
    };
    this.width = 200;
    this.height = proportionalSize(40);
  }
  draw() {
    ctx.fillStyle = "#acd157";
    ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
  }
}

class CheckPoint {
  constructor(x, y, z) {
    this.position = {
      x,
      y,
    };
    this.width = proportionalSize(40);
    this.height = proportionalSize(70);
    this.claimed = false;
  };

  draw() {
    ctx.fillStyle = "#f1be32";
    ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
  }
  claim() {
    this.width = 0;
    this.height = 0;
    this.position.y = Infinity;
    this.claimed = true;
  }
};

class Enemy {
  constructor(x, y, type = 'basic') {
    this.position = {
      x,
      y,
    };
    this.width = proportionalSize(30);
    this.height = proportionalSize(30);
    this.velocity = {
      x: -2,
      y: 0,
    };
    this.type = type;
    this.animationFrame = 0;
    this.animationSpeed = 0.1;
    this.isAlive = true;
  }

  draw() {
    if (!this.isAlive) return;

    // Enemy shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(this.position.x + 1, this.position.y + this.height - 1, this.width, 3);

    if (this.type === 'basic') {
      // Basic enemy - red with angry face
      const gradient = ctx.createLinearGradient(
        this.position.x, this.position.y,
        this.position.x, this.position.y + this.height
      );
      gradient.addColorStop(0, "#ff4757");
      gradient.addColorStop(0.5, "#ff3838");
      gradient.addColorStop(1, "#c44569");
      
      ctx.fillStyle = gradient;
      ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
      
      // Angry eyes
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(this.position.x + 6, this.position.y + 6, 4, 4);
      ctx.fillRect(this.position.x + 20, this.position.y + 6, 4, 4);
      
      ctx.fillStyle = "#000000";
      ctx.fillRect(this.position.x + 7, this.position.y + 7, 2, 2);
      ctx.fillRect(this.position.x + 21, this.position.y + 7, 2, 2);
      
      // Angry mouth
      ctx.fillStyle = "#000000";
      ctx.fillRect(this.position.x + 10, this.position.y + 18, 10, 2);
      
      // Spikes on top
      ctx.fillStyle = "#ff3838";
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(this.position.x + 5 + i * 8, this.position.y - 3, 2, 6);
      }
    } else if (this.type === 'flying') {
      // Flying enemy - purple with wings
      const gradient = ctx.createLinearGradient(
        this.position.x, this.position.y,
        this.position.x, this.position.y + this.height
      );
      gradient.addColorStop(0, "#a55eea");
      gradient.addColorStop(0.5, "#8b5cf6");
      gradient.addColorStop(1, "#7c3aed");
      
      ctx.fillStyle = gradient;
      ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
      
      // Wings (animated)
      const wingOffset = Math.sin(this.animationFrame * 3) * 2;
      ctx.fillStyle = "#c084fc";
      ctx.fillRect(this.position.x - 8, this.position.y + 8 + wingOffset, 6, 12);
      ctx.fillRect(this.position.x + this.width + 2, this.position.y + 8 - wingOffset, 6, 12);
      
      // Eyes
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(this.position.x + 8, this.position.y + 8, 3, 3);
      ctx.fillRect(this.position.x + 19, this.position.y + 8, 3, 3);
      
      ctx.fillStyle = "#000000";
      ctx.fillRect(this.position.x + 9, this.position.y + 9, 1, 1);
      ctx.fillRect(this.position.x + 20, this.position.y + 9, 1, 1);
    }

    // Update animation
    this.animationFrame += this.animationSpeed;
  }

  update() {
    if (!this.isAlive) return;
    
    this.draw();
    this.position.x += this.velocity.x;
    
    // Remove enemy if it goes off screen
    if (this.position.x + this.width < 0) {
      this.isAlive = false;
    }
  }
}

const player = new Player();

const platformPositions = [
  { x: 500, y: proportionalSize(450) },
  { x: 700, y: proportionalSize(400) },
  { x: 850, y: proportionalSize(350) },
  { x: 900, y: proportionalSize(350) },
  { x: 1050, y: proportionalSize(150) },
  { x: 2500, y: proportionalSize(450) },
  { x: 2900, y: proportionalSize(400) },
  { x: 3150, y: proportionalSize(350) },
  { x: 3900, y: proportionalSize(450) },
  { x: 4200, y: proportionalSize(400) },
  { x: 4400, y: proportionalSize(200) },
  { x: 4700, y: proportionalSize(150) },
];

const platforms = platformPositions.map(
  (platform) => new Platform(platform.x, platform.y)
);

const checkpointPositions = [
  { x: 1170, y: proportionalSize(80), z: 1 },
  { x: 2900, y: proportionalSize(330), z: 2 },
  { x: 4800, y: proportionalSize(80), z: 3 },
];

const checkpoints = checkpointPositions.map(
  (checkpoint) => new CheckPoint(checkpoint.x, checkpoint.y, checkpoint.z)
);

// Enemy positions
const enemyPositions = [
  { x: 600, y: proportionalSize(420), type: 'basic' },
  { x: 800, y: proportionalSize(370), type: 'basic' },
  { x: 1200, y: proportionalSize(120), type: 'flying' },
  { x: 1600, y: proportionalSize(420), type: 'basic' },
  { x: 2000, y: proportionalSize(370), type: 'basic' },
  { x: 2400, y: proportionalSize(320), type: 'basic' },
  { x: 3000, y: proportionalSize(300), type: 'flying' },
  { x: 3500, y: proportionalSize(420), type: 'basic' },
  { x: 4000, y: proportionalSize(370), type: 'basic' },
  { x: 4500, y: proportionalSize(150), type: 'flying' },
];

const enemies = enemyPositions.map(
  (enemy) => new Enemy(enemy.x, enemy.y, enemy.type)
);

const animate = () => {
  requestAnimationFrame(animate);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  platforms.forEach((platform) => {
    platform.draw();
  });

  checkpoints.forEach(checkpoint => {
    checkpoint.draw();
  });

  enemies.forEach(enemy => {
    enemy.update();
  });

  player.update();

  if (keys.rightKey.pressed && player.position.x < proportionalSize(400)) {
    player.velocity.x = 5;
  } else if (keys.leftKey.pressed && player.position.x > proportionalSize(100)) {
    player.velocity.x = -5;
  } else {
    player.velocity.x = 0;

    if (keys.rightKey.pressed && isCheckpointCollisionDetectionActive) {
      platforms.forEach((platform) => {
        platform.position.x -= 5;
      });

      checkpoints.forEach((checkpoint) => {
        checkpoint.position.x -= 5;
      });

      enemies.forEach((enemy) => {
        enemy.position.x -= 5;
      });
    
    } else if (keys.leftKey.pressed && isCheckpointCollisionDetectionActive) {
      platforms.forEach((platform) => {
        platform.position.x += 5;
      });

      checkpoints.forEach((checkpoint) => {
        checkpoint.position.x += 5;
      });

      enemies.forEach((enemy) => {
        enemy.position.x += 5;
      });
    }
  }

  platforms.forEach((platform) => {
    const collisionDetectionRules = [
      player.position.y + player.height <= platform.position.y,
      player.position.y + player.height + player.velocity.y >= platform.position.y,
      player.position.x >= platform.position.x - player.width / 2,
      player.position.x <=
        platform.position.x + platform.width - player.width / 3,
    ];

    if (collisionDetectionRules.every((rule) => rule)) {
      player.velocity.y = 0;
      return;
    }

    const platformDetectionRules = [
      player.position.x >= platform.position.x - player.width / 2,
      player.position.x <=
        platform.position.x + platform.width - player.width / 3,
      player.position.y + player.height >= platform.position.y,
      player.position.y <= platform.position.y + platform.height,
    ];

    if (platformDetectionRules.every(rule => rule)) {
      player.position.y = platform.position.y + player.height;
      player.velocity.y = gravity;
    };
  });

  checkpoints.forEach((checkpoint, index, checkpoints) => {
    const checkpointDetectionRules = [
      player.position.x >= checkpoint.position.x,
      player.position.y >= checkpoint.position.y,
      player.position.y + player.height <=
        checkpoint.position.y + checkpoint.height,
      isCheckpointCollisionDetectionActive,
      player.position.x - player.width <=
        checkpoint.position.x - checkpoint.width + player.width * 0.9,
      index === 0 || checkpoints[index - 1].claimed === true,
    ];

    if (checkpointDetectionRules.every((rule) => rule)) {
      checkpoint.claim();


      if (index === checkpoints.length - 1) {
        isCheckpointCollisionDetectionActive = false;
        showCheckpointScreen("You reached the final checkpoint!");
        movePlayer("ArrowRight", 0, false);
        setTimeout(() => {
          showVictoryScreen();
        }, 2000);
      } else {
        showCheckpointScreen("You reached a checkpoint!");
      }



    };
  });

  // Enemy collision detection
  enemies.forEach((enemy) => {
    if (!enemy.isAlive) return;

    const enemyCollisionRules = [
      player.position.x < enemy.position.x + enemy.width,
      player.position.x + player.width > enemy.position.x,
      player.position.y < enemy.position.y + enemy.height,
      player.position.y + player.height > enemy.position.y,
    ];

    if (enemyCollisionRules.every((rule) => rule)) {
      showGameOverScreen();
    }
  });
}


const keys = {
  rightKey: {
    pressed: false
  },
  leftKey: {
    pressed: false
  }
};

const movePlayer = (key, xVelocity, isPressed) => {
  if (!isCheckpointCollisionDetectionActive) {
    player.velocity.x = 0;
    player.velocity.y = 0;
    return;
  }

  switch (key) {
    case "ArrowLeft":
      keys.leftKey.pressed = isPressed;
      if (xVelocity === 0) {
        player.velocity.x = xVelocity;
      }
      player.velocity.x -= xVelocity;
      break;
    case "ArrowUp":
    case " ":
    case "Spacebar":
      player.velocity.y -= 8;
      break;
    case "ArrowRight":
      keys.rightKey.pressed = isPressed;
      if (xVelocity === 0) {
        player.velocity.x = xVelocity;
      }
      player.velocity.x += xVelocity;
  }
}

// Loading screen functions
const typewriterEffect = (element, text, speed = 100) => {
  element.innerHTML = '';
  element.classList.add('typewriter');
  
  let i = 0;
  const timer = setInterval(() => {
    if (i < text.length) {
      element.innerHTML += text.charAt(i);
      i++;
    } else {
      clearInterval(timer);
      setTimeout(() => {
        element.classList.remove('typewriter');
      }, 2000);
    }
  }, speed);
};

const showLoading = () => {
  loadingOverlay.classList.add('show');
  setTimeout(() => {
    typewriterEffect(loadingSubtitle, 'made by alyan shahid', 80);
  }, 500);
};

const hideLoading = () => {
  loadingOverlay.classList.remove('show');
  loadingSubtitle.innerHTML = '';
  loadingSubtitle.classList.remove('typewriter');
};

const showInitialLoader = () => {
  showLoading();
  setTimeout(() => {
    hideLoading();
    startScreen.style.display = 'block';
  }, 4000);
};

// Game functions
const updateScore = (points) => {
  gameScore += points;
  scoreElement.textContent = gameScore;
};

const updateCheckpoints = () => {
  checkpointsReached++;
  checkpointsElement.textContent = `${checkpointsReached}/3`;
  progressFill.style.width = `${(checkpointsReached / 3) * 100}%`;
  progressText.textContent = `${checkpointsReached}/3`;
};

const startGame = () => {
  showLoading();
  setTimeout(() => {
    hideLoading();
    canvas.style.display = "block";
    startScreen.style.display = "none";
    gameUI.style.display = "block";
    gameStarted = true;
    animate();
  }, 2000);
};

const restartGame = () => {
  gameScore = 0;
  checkpointsReached = 0;
  isCheckpointCollisionDetectionActive = true;
  gameStarted = false;
  
  // Reset UI
  scoreElement.textContent = "0";
  checkpointsElement.textContent = "0/3";
  progressFill.style.width = "0%";
  progressText.textContent = "0/3";
  
  // Reset checkpoints
  checkpoints.forEach(checkpoint => {
    checkpoint.claimed = false;
    checkpoint.width = proportionalSize(40);
    checkpoint.height = proportionalSize(70);
    checkpoint.position.y = checkpointPositions[checkpoints.indexOf(checkpoint)].y;
  });

  // Reset enemies
  enemies.forEach((enemy, index) => {
    enemy.isAlive = true;
    enemy.position.x = enemyPositions[index].x;
    enemy.position.y = enemyPositions[index].y;
    enemy.velocity.x = -2;
  });
  
  // Reset player
  player.position.x = proportionalSize(10);
  player.position.y = proportionalSize(400);
  player.velocity.x = 0;
  player.velocity.y = 0;
  
  // Show start screen
  victoryScreen.style.display = "none";
  gameOverScreen.style.display = "none";
  startScreen.style.display = "block";
  gameUI.style.display = "none";
  canvas.style.display = "none";
};

const showCheckpointScreen = (msg) => {
  checkpointScreen.style.display = "block";
  checkpointMessage.textContent = msg;
  updateCheckpoints();
  updateScore(100);
  
  if (isCheckpointCollisionDetectionActive) {
    setTimeout(() => (checkpointScreen.style.display = "none"), 2000);
  }
};

const showVictoryScreen = () => {
  finalScoreElement.textContent = gameScore;
  finalCheckpointsElement.textContent = "3/3";
  victoryScreen.style.display = "flex";
  gameUI.style.display = "none";
  canvas.style.display = "none";
};

const showGameOverScreen = () => {
  gameOverScoreElement.textContent = gameScore;
  gameOverCheckpointsElement.textContent = `${checkpointsReached}/3`;
  gameOverScreen.style.display = "flex";
  gameUI.style.display = "none";
  canvas.style.display = "none";
  isCheckpointCollisionDetectionActive = false;
};

// Event listeners
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);
gameOverRestartBtn.addEventListener("click", restartGame);

window.addEventListener("keydown", ({ key }) => {
  if (gameStarted) {
    movePlayer(key, 8, true);
  }
});

window.addEventListener("keyup", ({ key }) => {
  if (gameStarted) {
    movePlayer(key, 0, false);
  }
});

// Initialize the game
const initializeGame = () => {
  showInitialLoader();
};

// Start the game when DOM is loaded
document.addEventListener("DOMContentLoaded", initializeGame);
