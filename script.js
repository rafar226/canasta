const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const timeElement = document.getElementById('time');

canvas.width = 400;
canvas.height = 600;

let score = 0;
let timeLeft = 60; // Tiempo en segundos
let gameActive = true;

// --- SISTEMA DE SONIDO (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'point') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // Nota aguda
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.1);
        oscillator.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'bomb') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(100, audioCtx.currentTime); // Nota grave/ruido
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        oscillator.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.3);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
        oscillator.stop(audioCtx.currentTime + 0.3);
    }
}

const basket = {
    width: 80,
    height: 50,
    x: canvas.width / 2 - 40,
    y: canvas.height - 70,
    emoji: "🧺"
};

const items = [];
const types = [
    { symbol: "🍎", points: 10, isBomb: false },
    { symbol: "🍕", points: 15, isBomb: false },
    { symbol: "💰", points: 50, isBomb: false },
    { symbol: "🍦", points: 20, isBomb: false },
    { symbol: "💣", points: -100, isBomb: true }
];

// Temporizador
const timerInterval = setInterval(() => {
    if (gameActive) {
        timeLeft--;
        timeElement.innerText = timeLeft;
        if (timeLeft <= 0) endGame();
    }
}, 1000);

function moveBasket(e) {
    if (!gameActive) return;
    
    let clientX;
    if (e.touches) {
        clientX = e.touches[0].clientX;
    } else {
        clientX = e.clientX;
    }

    const rect = canvas.getBoundingClientRect();
    // Esta fórmula ajusta el toque a la escala real del canvas
    const scaleX = canvas.width / rect.width; 
    const mouseX = (clientX - rect.left) * scaleX;
    
    basket.x = mouseX - basket.width / 2;

    // Limites
    if (basket.x < 0) basket.x = 0;
    if (basket.x > canvas.width - basket.width) basket.x = canvas.width - basket.width;
}

window.addEventListener('mousemove', moveBasket);
window.addEventListener('touchmove', (e) => {
    moveBasket(e);
    e.preventDefault(); // Evita que la pantalla rebote en móvil
}, { passive: false });

function createItem() {
    const type = types[Math.floor(Math.random() * types.length)];
    items.push({
        x: Math.random() * (canvas.width - 30),
        y: -30,
        speed: 3 + Math.random() * 4,
        ...type
    });
}

// Opcional: Activar pantalla completa al primer toque
window.addEventListener('touchstart', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(e => console.log(e));
    }
}, { once: true });

function update() {
    if (!gameActive) return;

    if (Math.random() < 0.03) createItem();

    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        item.y += item.speed;

        if (item.y + 20 > basket.y && item.x > basket.x && item.x < basket.x + basket.width) {
            score += item.points;
            if (item.isBomb) {
                playSound('bomb');
            } else {
                playSound('point');
            }
            items.splice(i, 1);
            if (score < 0) score = 0;
        } 
        else if (item.y > canvas.height) {
            if (!item.isBomb) score -= 5;
            items.splice(i, 1);
        }
    }
    scoreElement.innerText = score;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar canasta
    ctx.font = "50px Arial";
    ctx.fillText(basket.emoji, basket.x, basket.y + 40);

    // Dibujar items
    ctx.font = "30px Arial";
    items.forEach(item => {
        ctx.fillText(item.symbol, item.x, item.y);
    });

    if (gameActive) {
        requestAnimationFrame(() => {
            update();
            draw();
        });
    }
}

function endGame() {
    gameActive = false;
    clearInterval(timerInterval);
    alert("¡Tiempo agotado! Tu puntuación final es: " + score);
    location.reload(); // Reinicia el juego
}

draw();