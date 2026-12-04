const scriptList = document.getElementById('script-list');
const sprite = document.getElementById('sprite');
const speechBubble = document.getElementById('speech-bubble');
const statusBar = document.getElementById('status-bar');

// 角色狀態 (Scratch 座標中心為 0, 0；預設面向右方 90 度)
let state = {
    x: 0,
    y: 0,
    direction: 90
};

let isRunning = false;

// 1. 點擊左側積木，加入到中間腳本區
document.querySelectorAll('.palette .block').forEach(block => {
    block.addEventListener('click', () => {
        const clone = block.cloneNode(true);
        
        // 加入刪除單個積木的按鈕
        const delBtn = document.createElement('button');
        delBtn.textContent = '✕';
        delBtn.className = 'delete-btn';
        delBtn.onclick = (e) => {
            e.stopPropagation();
            clone.remove();
        };
        
        clone.appendChild(delBtn);
        scriptList.appendChild(clone);
    });
});

// 清空所有積木
document.getElementById('clear-script').addEventListener('click', () => {
    isRunning = false;
    scriptList.innerHTML = '';
});

// 重設角色位置與狀態
function resetSprite() {
    isRunning = false;
    state = { x: 0, y: 0, direction: 90 };
    speechBubble.style.display = 'none';
    updateSpriteVisual();
}

document.getElementById('reset-btn').addEventListener('click', resetSprite);
document.getElementById('stop-btn').addEventListener('click', () => {
    isRunning = false;
});

// 更新舞台上的角色畫面與座標顯示
function updateSpriteVisual() {
    // CSS 的 rotate(0deg) 對應 Scratch 的 90 度(朝右)
    const cssAngle = state.direction - 90;
    sprite.style.transform = `translate(calc(-50% + ${state.x}px), calc(-50% - ${state.y}px)) rotate(${cssAngle}deg)`;
    statusBar.textContent = `X: ${Math.round(state.x)} | Y: ${Math.round(state.y)} | 方向: ${state.direction}°`;
}

// 延遲工具函數
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 執行單一積木的動作
async function executeBlock(block) {
    if (!isRunning) return;

    block.classList.add('block-active');
    const type = block.dataset.type;
    const val = block.dataset.val;

    switch (type) {
        case 'move':
            const steps = Number(val);
            const rad = (state.direction - 90) * (Math.PI / 180);
            state.x += Math.cos(rad) * steps;
            state.y -= Math.sin(rad) * steps;
            updateSpriteVisual();
            await sleep(250);
            break;

        case 'turnRight':
            state.direction = (state.direction + Number(val)) % 360;
            updateSpriteVisual();
            await sleep(250);
            break;

        case 'turnLeft':
            state.direction = (state.direction - Number(val) + 360) % 360;
            updateSpriteVisual();
            await sleep(250);
            break;

        case 'gotoCenter':
            state.x = 0;
            state.y = 0;
            state.direction = 90;
            updateSpriteVisual();
            await sleep(250);
            break;

        case 'say':
            speechBubble.textContent = val;
            speechBubble.style.display = 'block';
            await sleep(400);
            break;

        case 'clearSay':
            speechBubble.style.display = 'none';
            await sleep(200);
            break;

        case 'wait':
            await sleep(Number(val) * 1000);
            break;
    }

    block.classList.remove('block-active');
}

// 2. 按下「綠旗」執行整個積木序列
document.getElementById('run-btn').addEventListener('click', async () => {
    if (isRunning) return;
    const blocks = Array.from(scriptList.querySelectorAll('.block'));
    if (blocks.length === 0) return;

    isRunning = true;

    for (let i = 0; i < blocks.length; i++) {
        if (!isRunning) break;
        const current = blocks[i];

        // 處理「重複執行」積木：重複執行它後面的所有積木
        if (current.dataset.type === 'repeat') {
            const count = Number(current.dataset.val);
            const remainingBlocks = blocks.slice(i + 1);
            
            for (let r = 0; r < count; r++) {
                if (!isRunning) break;
                for (const subBlock of remainingBlocks) {
                    if (!isRunning) break;
                    await executeBlock(subBlock);
                }
            }
            break; // 迴圈執行完畢後結束主流程
        } else {
            await executeBlock(current);
        }
    }

    isRunning = false;
});
