const fs = require('fs');

let gameCode = fs.readFileSync('script.js', 'utf8');

// Mock DOM
let mockEls = {};
class MockEl {
    constructor() { this.classList = { remove: ()=>{}, add: ()=>{} }; this.style = {}; }
    addEventListener() {}
    appendChild() {}
    remove() {}
}
const document = {
    getElementById: (id) => mockEls[id] = mockEls[id] || new MockEl(),
    querySelector: () => new MockEl(),
    querySelectorAll: () => [new MockEl()],
    createElement: () => new MockEl(),
};
const window = {
    addEventListener: () => {}
};
const canvas = { width: 800, height: 600, getContext: () => ({
    fillRect: ()=>{}, fillText: ()=>{}, arc: ()=>{}, beginPath: ()=>{}, stroke: ()=>{},
    fill: ()=>{}, moveTo: ()=>{}, lineTo: ()=>{}, save: ()=>{}, restore: ()=>{},
    translate: ()=>{}, rotate: ()=>{}, shadowBlur: 0, shadowColor: '', closePath: ()=>{},
    clearRect: ()=>{}, createRadialGradient: () => ({ addColorStop: ()=>{} })
})};

// Overwrite document.getElementById for real
gameCode = gameCode.replace(/document\.getElementById/g, "document.getElementById");

const performance = { now: () => Date.now() };

let rafCallbacks = [];
const requestAnimationFrame = (cb) => { rafCallbacks.push(cb); };

// Execute game code in this context
eval(gameCode);

// trigger initGame
initGame();

// clear all aliens to force boss passage
aliens = [];

console.log("Simulating wave transition...");
update(); // Should increase wave to 2
console.log("Wave after update 1:", currentWave);
aliens = [];
update(); // wave 3
console.log("Wave after update 2:", currentWave);
aliens = [];
update(); // BOSS
console.log("Game state after update 3:", gameState);

// Now simulate boss update
try {
    for(let i=0; i<100; i++) {
        update();
    }
    console.log("Boss ticked 100 times successfully.");
} catch(e) {
    console.error("Error during boss update:", e);
}
