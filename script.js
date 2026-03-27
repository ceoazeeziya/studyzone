const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');

// Game Constants
const TILE_SIZE = 20;
const CANVAS_SIZE = 400; // 20x20 grid
const ALPHABET_EN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const ALPHABET_ML = ["അ", "ആ", "ഇ", "ഈ", "ഉ", "ഊ", "ഋ", "എ", "ഏ", "ഐ", "ഒ", "ഓ", "ഔ", "അം", "അഃ", "ക", "ഖ", "ഗ", "ഘ", "ങ"];
const ALPHABET_AR = ["ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "هـ", "و", "ي"];

const WORDS_EN = ["MOTHER", "FATHER", "SISTER", "BROTHER"];
const WORDS_ML = [["ഉ", "മ്മ"], ["ഉ", "പ്പ"]];
const WORDS_AR = [["أ", "م"], ["أ", "ب"]];

let currentWordsList = WORDS_EN;
let currentWordIndex = 0;
let gameMode = 'ALPHABET'; // 'ALPHABET' or 'WORD'
let currentAlphabet = ALPHABET_EN;

// Game State Variables
let snake = [];
let targetIndex = 0;
let letters = []; // Array of objects {char, x, y, isTarget}
let score = 0;
let snakeColor = "#4CAF50"; // Default green
let gameRunning = false;
let soundEnabled = true;

// Continuous Movement State
let currentDx = TILE_SIZE;
let currentDy = 0;
let lastRenderTime = 0;
const SNAKE_SPEED = 4; // Moves per second

// Audio Elements
const soundEat = document.getElementById('sound-eat');
const soundWrong = document.getElementById('sound-wrong');
const soundWin = document.getElementById('sound-win');
const bgm = document.getElementById('bgm');

// DOM Elements
const screens = {
    start: document.getElementById('start-screen'),
    options: document.getElementById('options-screen'),
    game: document.getElementById('game-screen'),
    gameover: document.getElementById('gameover-screen'),
    win: document.getElementById('win-screen')
};

const uiScore = document.getElementById('score');
const uiTargetLetter = document.getElementById('target-letter');
const uiFinalScore = document.getElementById('final-score-val');
const uiGameoverReason = document.getElementById('gameover-reason');

// Event Listeners for UI
// Event Listeners for UI
document.getElementById('btn-start').addEventListener('click', () => { currentWordsList = WORDS_EN; startGame('ALPHABET', ALPHABET_EN); });
document.getElementById('btn-start-malayalam').addEventListener('click', () => { currentWordsList = WORDS_ML; startGame('ALPHABET', ALPHABET_ML); });
document.getElementById('btn-start-arabic').addEventListener('click', () => { currentWordsList = WORDS_AR; startGame('ALPHABET', ALPHABET_AR); });
document.getElementById('btn-options').addEventListener('click', () => showScreen('options'));
document.getElementById('btn-back-options').addEventListener('click', () => showScreen('start'));
document.getElementById('btn-quit').addEventListener('click', () => { gameRunning = false; bgm.pause(); showScreen('start'); });
document.getElementById('btn-restart').addEventListener('click', () => startGame(gameMode, gameMode === 'ALPHABET' ? currentAlphabet : currentWordsList[currentWordIndex]));
document.getElementById('btn-back-over').addEventListener('click', () => showScreen('start'));
document.getElementById('btn-play-again').addEventListener('click', () => startGame(gameMode, gameMode === 'ALPHABET' ? currentAlphabet : currentWordsList[currentWordIndex]));

document.getElementById('btn-next-level').addEventListener('click', () => {
    if (gameMode === 'ALPHABET') {
        currentWordIndex = 0;
        startGame('WORD', currentWordsList[currentWordIndex]);
    } else {
        currentWordIndex++;
        if (currentWordIndex < currentWordsList.length) {
            startGame('WORD', currentWordsList[currentWordIndex]);
        }
    }
});

document.getElementById('btn-back-win').addEventListener('click', () => showScreen('start'));

// Options Logic
document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
        e.target.classList.add('selected');
        snakeColor = e.target.dataset.color;
    });
});

const btnToggleSound = document.getElementById('btn-toggle-sound');
if (btnToggleSound) {
    btnToggleSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnToggleSound.innerText = soundEnabled ? 'Sound: ON' : 'Sound: OFF';
        btnToggleSound.className = soundEnabled ? 'btn-small primary' : 'btn-small danger';
        if (!soundEnabled) bgm.pause();
        else if (gameRunning) bgm.play().catch(e => console.log(e));
    });
}

let bgIndex = 1;
document.getElementById('btn-toggle-bg').addEventListener('click', () => {
    bgIndex = bgIndex === 1 ? 2 : 1;
    document.body.className = bgIndex === 2 ? 'bg-pattern-2' : '';
});

// Keyboard Controls (Continuous Movement)
window.addEventListener('keydown', (e) => {
    if (!gameRunning) return;

    switch(e.key) {
        case 'ArrowUp': case 'w': case 'W': 
            if (currentDy === 0) { currentDx = 0; currentDy = -TILE_SIZE; } break;
        case 'ArrowDown': case 's': case 'S': 
            if (currentDy === 0) { currentDx = 0; currentDy = TILE_SIZE; } break;
        case 'ArrowLeft': case 'a': case 'A': 
            if (currentDx === 0) { currentDx = -TILE_SIZE; currentDy = 0; } break;
        case 'ArrowRight': case 'd': case 'D': 
            if (currentDx === 0) { currentDx = TILE_SIZE; currentDy = 0; } break;
        default: return; // Not an arrow key
    }

    e.preventDefault(); // Prevent scrolling
});

// Mobile Controls
const moveUp = () => { if(gameRunning && currentDy === 0) { currentDx = 0; currentDy = -TILE_SIZE; } };
const moveDown = () => { if(gameRunning && currentDy === 0) { currentDx = 0; currentDy = TILE_SIZE; } };
const moveLeft = () => { if(gameRunning && currentDx === 0) { currentDx = -TILE_SIZE; currentDy = 0; } };
const moveRight = () => { if(gameRunning && currentDx === 0) { currentDx = TILE_SIZE; currentDy = 0; } };

document.getElementById('btn-up').addEventListener('click', moveUp);
   // Also handle touch events for responsiveness
document.getElementById('btn-down').addEventListener('click', moveDown);
document.getElementById('btn-left').addEventListener('click', moveLeft);
document.getElementById('btn-right').addEventListener('click', moveRight);

// Navigation Function
function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
        screen.classList.add('hidden');
    });
    screens[screenName].classList.remove('hidden');
    screens[screenName].classList.add('active');
}

// Initialization and Setup
function startGame(mode, data) {
    gameMode = mode;
    currentAlphabet = mode === 'ALPHABET' ? data : (Array.isArray(data) ? data : data.split(""));
    snake = [
        { x: 10 * TILE_SIZE, y: 10 * TILE_SIZE }
    ];
    targetIndex = 0; // Starts at 0
    score = 0;
    
    currentDx = TILE_SIZE;
    currentDy = 0;
    lastRenderTime = 0;
    gameRunning = true;
    
    document.getElementById('final-score-max').innerText = currentAlphabet.length;
    
    updateScoreUI();
    spawnLetters();
    showScreen('game');
    
    // BGM
    bgm.currentTime = 0;
    if (soundEnabled) bgm.play().catch(e => console.log('BGM autoplay blocked'));

    window.requestAnimationFrame(gameLoop);
}

function gameLoop(currentTime) {
    if (!gameRunning) return;
    window.requestAnimationFrame(gameLoop);
    
    const secondsSinceLastRender = (currentTime - lastRenderTime) / 1000;
    if (secondsSinceLastRender < 1 / SNAKE_SPEED) return;

    lastRenderTime = currentTime;
    moveSnake(currentDx, currentDy);
}

function spawnLetters() {
    letters = [];
    const targetChar = currentAlphabet[targetIndex];
    
    // Spawn Target
    letters.push({
        char: targetChar,
        x: getRandomPos(),
        y: getRandomPos(),
        isTarget: true
    });

    // Spawn 2 random WRONG letters
    for(let i=0; i<2; i++) {
        let wrongChar;
        do {
            const randomIndex = Math.floor(Math.random() * currentAlphabet.length);
            wrongChar = currentAlphabet[randomIndex];
        } while (wrongChar === targetChar);

        letters.push({
            char: wrongChar,
            x: getRandomPos(),
            y: getRandomPos(),
            isTarget: false
        });
    }

    // Attempt to avoid spawning letters directly ON the snake or on top of each other
    // (A more complex while loop could guarantee this, but this works well enough for simple version)
}

function getRandomPos() {
    return Math.floor(Math.random() * (CANVAS_SIZE / TILE_SIZE)) * TILE_SIZE;
}

// Update the UI
function updateScoreUI() {
    uiScore.innerText = score;
    if (gameMode === 'ALPHABET') {
        document.getElementById('target-label').innerText = 'Next: ';
        uiTargetLetter.innerText = targetIndex < currentAlphabet.length ? currentAlphabet[targetIndex] : 'WIN!';
    } else {
        document.getElementById('target-label').innerText = 'Word: ';
        let progress = currentAlphabet.map((char, i) => i < targetIndex ? char : '_').join(' ');
        if (targetIndex >= currentAlphabet.length) progress = currentAlphabet.join('');
        uiTargetLetter.innerText = progress;
    }
}

// Logic: Core Movement
function moveSnake(dx, dy) {
    // Only process if movement occurred
    if (dx === 0 && dy === 0) return;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall Collision Check
    if (head.x < 0 || head.x >= CANVAS_SIZE || head.y < 0 || head.y >= CANVAS_SIZE) {
        gameOver("You bumped into the wall!");
        return;
    }

    // Self Collision Check (don't bump into your own body)
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            gameOver("You bit your own tail!");
            return;
        }
    }

    // Move logic
    snake.unshift(head); // Add new head

    // Check if ate any letter
    let ateLetter = false;
    let ateIndex = -1;

    for (let i = 0; i < letters.length; i++) {
        if (head.x === letters[i].x && head.y === letters[i].y) {
            ateLetter = true;
            ateIndex = i;
            break;
        }
    }

    if (ateLetter) {
        const eaten = letters[ateIndex];
        if (eaten.isTarget) {
            // Correct letter
            playSound(soundEat);
            score++;
            targetIndex++;
            updateScoreUI();
            
            if (targetIndex >= currentAlphabet.length) {
                gameWin();
                return;
            } else {
                spawnLetters(); // new letters
            }
        } else {
            // Wrong letter
            playSound(soundWrong);
            gameOver(`You ate ${eaten.char} instead of ${currentAlphabet[targetIndex]}!`);
            return;
        }
    } else {
        // If didn't eat target, pop the tail to keep length same
        snake.pop();
    }

    draw();
}

// Game Over / Win
function gameOver(reason) {
    gameRunning = false;
    bgm.pause();
    uiGameoverReason.innerText = reason;
    uiFinalScore.innerText = score;
    showScreen('gameover');
}

function gameWin() {
    gameRunning = false;
    bgm.pause();
    playSound(soundWin);
    
    if (gameMode === 'ALPHABET') {
        document.getElementById('win-message').innerText = "You ate all the letters!";
        document.getElementById('btn-next-level').classList.remove('hidden');
    } else {
        document.getElementById('win-message').innerText = `You spelled ${currentAlphabet.join('')}!`;
        if (currentWordIndex < currentWordsList.length - 1) {
            document.getElementById('btn-next-level').classList.remove('hidden');
            document.getElementById('btn-next-level').innerText = "Next Word!";
        } else {
            document.getElementById('btn-next-level').classList.add('hidden');
            document.getElementById('win-message').innerText += " You finished all words!! 🎉";
        }
    }
    
    showScreen('win');
}

function playSound(audio) {
    if (!soundEnabled) return;
    audio.currentTime = 0;
    audio.play().catch(e => console.log('Audio blocked', e));
}

// Rendering
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid background (optional nice touch for kids)
    ctx.strokeStyle = '#c6dec6';
    for(let i=0; i<=CANVAS_SIZE; i+=TILE_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CANVAS_SIZE);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CANVAS_SIZE, i);
        ctx.stroke();
    }

    // Draw Snake
    for (let i = 0; i < snake.length; i++) {
        // Head is slightly different
        if (i === 0) {
            ctx.fillStyle = snakeColor;
            ctx.beginPath();
            ctx.roundRect(snake[i].x, snake[i].y, TILE_SIZE, TILE_SIZE, 5);
            ctx.fill();
            
            // Draw eyes
            ctx.fillStyle = "white";
            ctx.beginPath(); ctx.arc(snake[i].x + 5, snake[i].y + 5, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(snake[i].x + 15, snake[i].y + 5, 2, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = "black";
            ctx.beginPath(); ctx.arc(snake[i].x + 5, snake[i].y + 5, 1, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(snake[i].x + 15, snake[i].y + 5, 1, 0, Math.PI*2); ctx.fill();
        } else {
            ctx.fillStyle = shadeColor(snakeColor, 20); // slightly lighter/darker
            ctx.beginPath();
            ctx.roundRect(snake[i].x + 2, snake[i].y + 2, TILE_SIZE - 4, TILE_SIZE - 4, 3);
            ctx.fill();

            let charIndexToDraw = targetIndex - i;
            if (charIndexToDraw >= 0 && charIndexToDraw < targetIndex) {
                let charToDraw = currentAlphabet[charIndexToDraw];
                ctx.fillStyle = "white";
                ctx.font = "bold 14px 'Fredoka One', sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(charToDraw, snake[i].x + TILE_SIZE/2, snake[i].y + TILE_SIZE/2 + 1);
            }
        }
    }

    // Draw Letters
    ctx.font = "bold 16px 'Fredoka One', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < letters.length; i++) {
        // Draw apple/circle background
        ctx.beginPath();
        ctx.arc(letters[i].x + TILE_SIZE/2, letters[i].y + TILE_SIZE/2, TILE_SIZE/2 - 2, 0, Math.PI*2);
        
        if (letters[i].isTarget) {
            ctx.fillStyle = '#FFDC00'; // Yellow for correct
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FF851B';
            ctx.stroke();
            ctx.fillStyle = '#D8000C'; // Red text
        } else {
            ctx.fillStyle = '#FFFFFF'; // White for wrong
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FF4136';
            ctx.stroke();
            ctx.fillStyle = '#333333'; // Black text
        }
        
        // Draw char
        ctx.fillText(letters[i].char, letters[i].x + TILE_SIZE/2, letters[i].y + TILE_SIZE/2 + 1);
    }
}

// Utility to slightly shift colors
function shadeColor(color, percent) {
    let R = parseInt(color.substring(1,3),16);
    let G = parseInt(color.substring(3,5),16);
    let B = parseInt(color.substring(5,7),16);

    R = parseInt(R * (100 + percent) / 100);
    G = parseInt(G * (100 + percent) / 100);
    B = parseInt(B * (100 + percent) / 100);

    R = (R<255)?R:255;  
    G = (G<255)?G:255;  
    B = (B<255)?B:255;  

    let RR = ((R.toString(16).length==1)?"0"+R.toString(16):R.toString(16));
    let GG = ((G.toString(16).length==1)?"0"+G.toString(16):G.toString(16));
    let BB = ((B.toString(16).length==1)?"0"+B.toString(16):B.toString(16));

    return "#"+RR+GG+BB;
}

// First draw
draw();
