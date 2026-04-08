// 遊戲狀態：'start', 'playing', 'failed', 'success'
let gameState = 'start'; 
let level = 1; // 目前關卡
let startTime = 0, endTime = 0;
let bubbles = []; 
let isMoving = false; // 現在代表：滑鼠是否正在按住並控制小魚
let seaweed = [];
let playerPos;
let pathPoints = []; // 安全路徑的點
let currentPathWidth = 150; 
let targetEnd = { x: 750, y: 300 }; // 終點座標

function setup() {
  let canvas = createCanvas(800, 600);
  canvas.parent('game-container');
  
  // 初始化玩家位置
  playerPos = createVector(50, height / 2);

  // 生成氣泡背景
  for (let i = 0; i < 20; i++) {
    bubbles.push({
      x: random(width),
      y: random(height),
      size: random(5, 15),
      speed: random(1, 3)
    });
  }

  // 生成海草裝飾
  for (let i = 0; i < 15; i++) {
    seaweed.push({
      x: random(width),
      h: random(50, 150),
      offset: random(TWO_PI)
    });
  }

  initLevel(1);
}

function draw() {
  drawOceanBackground();

  if (gameState === 'start') {
    drawStartScreen();
  } else if (gameState === 'playing') {
    runGame();
  } else if (gameState === 'failed') {
    drawEndScreen('撞到礁石了！', color(255, 100, 100));
  } else if (gameState === 'success') {
    drawEndScreen(`完成第 ${level} 關！`, color(100, 255, 100));
  } else if (gameState === 'allSuccess') {
    drawEndScreen('恭喜完成全部關卡！', color(255, 215, 0));
  }
}

// ── 繪製海洋背景與動畫 ──
function drawOceanBackground() {
  // 漸層海水
  background(0, 30, 60);
  
  // 繪製氣泡
  noStroke();
  fill(255, 255, 255, 100);
  for (let b of bubbles) {
    ellipse(b.x, b.y, b.size);
    b.y -= b.speed;
    if (b.y < -20) b.y = height + 20;
  }

  // 繪製海草
  stroke(20, 100, 50);
  strokeWeight(4);
  for (let s of seaweed) {
    let wave = sin(frameCount * 0.05 + s.offset) * 10;
    line(s.x, height, s.x + wave, height - s.h);
  }
}

// ── 安全路徑繪製 ──
function drawPath() {
  noFill();
  stroke(0, 150, 255, 100); // 外發光
  strokeWeight(currentPathWidth + 10);
  beginShape();
  for (let p of pathPoints) vertex(p.x, p.y);
  endShape();

  stroke(50, 200, 255); // 主要路徑
  strokeWeight(currentPathWidth);
  beginShape();
  for (let p of pathPoints) vertex(p.x, p.y);
  endShape();

  // 終點提示
  fill(255, 200, 0);
  noStroke();
  ellipse(targetEnd.x, targetEnd.y, 40);
  fill(0);
  textAlign(CENTER, CENTER);
  text("終點", targetEnd.x, targetEnd.y);
}

// ── 遊戲核心邏輯 ──
function runGame() {
  drawPath();
  
  // 1. 移動邏輯：滑鼠放上魚即可出發，不再需要按住滑鼠
  let dToMouse = dist(mouseX, mouseY, playerPos.x, playerPos.y);
  
  // 增加觸碰範圍至 60，讓滑鼠更容易領取小魚
  if (!isMoving && dToMouse < 60) {
    isMoving = true;
    if (startTime === 0) startTime = millis(); // 觸碰到魚時開始計時
  }

  if (isMoving) {
    // 小魚平滑跟隨滑鼠
    playerPos.x = lerp(playerPos.x, mouseX, 0.15);
    playerPos.y = lerp(playerPos.y, mouseY, 0.15);
  }

  // 繪製小魚
  push();
  translate(playerPos.x, playerPos.y);
  fill(255, 150, 0);
  ellipse(0, 0, 30, 20); // 魚身
  triangle(-15, 0, -25, -10, -25, 10); // 魚尾
  fill(255);
  ellipse(10, -2, 5, 5); // 眼睛
  pop();

  // 2. 碰撞判定邏輯修正
  if (isMoving) {
    let minDist = 999999;
    for (let i = 0; i < pathPoints.length - 1; i++) {
      // 計算魚的中心點到每一段路徑中心線的距離
      let d = getDistanceToSegment(playerPos.x, playerPos.y, pathPoints[i].x, pathPoints[i].y, pathPoints[i+1].x, pathPoints[i+1].y);
      if (d < minDist) minDist = d;
    }

    // 判定寬度 = (路徑寬度 / 2) + 額外容錯 (20px)
    // 這樣即使魚的身邊緣稍微碰到邊界也還算安全
    if (minDist > (currentPathWidth / 2) + 20) {
      gameState = 'failed';
      isMoving = false;
    }
  } else {
    // 顯示操作提示
    if (startTime === 0 && gameState === 'playing') {
      fill(255, 255, 0);
      noStroke();
      textAlign(CENTER);
      textSize(18);
      text(`第 ${level} 關：將滑鼠移到魚身上開始！`, 200, height/2 - 40);
    }
  }

  // 2. 成功判定：檢查是否到達終點
  if (dist(playerPos.x, playerPos.y, targetEnd.x, targetEnd.y) < 40) {
    endTime = millis();
    if (level < 3) {
      gameState = 'success';
    } else {
      gameState = 'allSuccess';
    }
    isMoving = false;
  }

  // 3. 顯示計時
  let time = (startTime > 0) ? (endTime ? (endTime - startTime) : (millis() - startTime)) / 1000 : 0;
  fill(255);
  textSize(20);
  textAlign(LEFT);
  text(`計時: ${time.toFixed(2)}s`, 20, 30);
}

function initLevel(lvl) {
  level = lvl;
  isMoving = false;
  startTime = 0;
  endTime = 0;
  playerPos = createVector(50, height / 2);

  if (lvl === 1) {
    currentPathWidth = 150;
    pathPoints = [
      {x: 0, y: 300}, {x: 800, y: 300}
    ];
    targetEnd = { x: 750, y: 300 };
  } else if (lvl === 2) {
    currentPathWidth = 100;
    pathPoints = [
      {x: 0, y: 300}, {x: 200, y: 300}, {x: 400, y: 100}, {x: 600, y: 500}, {x: 800, y: 300}
    ];
    targetEnd = { x: 750, y: 300 };
  } else if (lvl === 3) {
    currentPathWidth = 70;
    pathPoints = [
      {x: 0, y: 300}, {x: 150, y: 100}, {x: 300, y: 500}, {x: 450, y: 100}, {x: 600, y: 500}, {x: 800, y: 300}
    ];
    targetEnd = { x: 750, y: 300 };
  }
}

function getDistanceToSegment(px, py, x1, y1, x2, y2) {
  let l2 = Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2);
  if (l2 === 0) return dist(px, py, x1, y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t)); // 限制在線段區間內
  return dist(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
}

// ── UI 畫面 ──
function drawStartScreen() {
  fill(0, 0, 0, 150);
  rect(0, 0, width, height);
  fill(255);
  textAlign(CENTER);
  textSize(50);
  text("海洋探險挑戰", width / 2, height / 2 - 50);
  textSize(20);
  text("引導小魚留在水流中，避開礁石！", width / 2, height / 2);
  
  // 開始按鈕
  fill(0, 183, 255);
  rect(width / 2 - 60, height / 2 + 40, 120, 50, 10);
  fill(255);
  text("開始遊戲", width / 2, height / 2 + 73);
}

function drawEndScreen(msg, textColor) {
  fill(0, 0, 0, 180);
  rect(0, 0, width, height);
  fill(textColor);
  textAlign(CENTER);
  textSize(50);
  text(msg, width / 2, height / 2 - 20);
  
  fill(255);
  textSize(20);
  if (gameState === 'success') {
    let finalTime = (endTime - startTime) / 1000;
    text(`完成時間: ${finalTime.toFixed(2)} 秒`, width / 2, height / 2 + 30);
  }
  text("點擊畫面重新開始", width / 2, height / 2 + 80);
}

// ── 滑鼠互動 ──
function mousePressed() {
  if (gameState === 'start') {
    // 檢查點擊是否在開始按鈕範圍
    if (mouseX > width/2 - 60 && mouseX < width/2 + 60 && mouseY > height/2 + 40 && mouseY < height/2 + 90) {
      startGame();
    }
  } else if (gameState === 'failed') {
    initLevel(level); // 重啟當前關卡
    gameState = 'playing';
  } else if (gameState === 'success') {
    initLevel(level + 1); // 進入下一關
    gameState = 'playing';
  } else if (gameState === 'allSuccess') {
    initLevel(1); // 回到第一關
    gameState = 'start';
  }
}

function startGame() {
  gameState = 'playing';
  initLevel(1);
}