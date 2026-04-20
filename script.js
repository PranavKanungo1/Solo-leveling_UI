// Global State
let playerData = {
    name: '',
    title: '',
    level: 1,
    stats: { str: 10, agi: 10, sen: 10, vit: 10, int: 10 },
    quests: [], // Will hold objects: { name, target, current }
    questCompleted: false
};

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const questSetupScreen = document.getElementById('quest-setup-screen');
const bootScreen = document.getElementById('boot-sequence');
const systemUI = document.getElementById('system-ui');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    
    // Check if user is already logged in
    if (playerData.name && playerData.quests.length > 0) {
        // Skip setup, go straight to boot sequence
        loginScreen.classList.remove('active-screen');
        startBootSequence();
    } else {
        // Clear stale data just in case
        localStorage.removeItem('shadowSystemData');
    }
});

function loadData() {
    const savedData = localStorage.getItem('shadowSystemData');
    if (savedData) {
        playerData = JSON.parse(savedData);
    }
}

function saveData() {
    localStorage.setItem('shadowSystemData', JSON.stringify(playerData));
}

function setupEventListeners() {
    // 1. Registration Form Submit
    document.getElementById('registration-form').addEventListener('submit', (e) => {
        e.preventDefault();
        playerData.name = document.getElementById('player-name-input').value;
        playerData.title = document.getElementById('player-title-input').value;
        
        loginScreen.classList.remove('active-screen');
        questSetupScreen.classList.add('active-screen');
    });

    // 2. Quest Setup Form Submit
    document.getElementById('quest-setup-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const questNames = document.querySelectorAll('.q-name');
        const questTargets = document.querySelectorAll('.q-target');
        const questHours = document.querySelectorAll('.q-hours');
        const questMins = document.querySelectorAll('.q-mins');
        
        playerData.quests = [];
        for (let i = 0; i < questNames.length; i++) {
            if (questNames[i].value && questTargets[i].value) {
                playerData.quests.push({
                    id: 'q' + i,
                    name: questNames[i].value,
                    target: parseInt(questTargets[i].value),
                    hours: parseInt(questHours[i].value) || 0,
                    mins: parseInt(questMins[i].value) || 0,
                    current: 0
                });
            }
        }
        
        playerData.questCompleted = false;
        saveData();
        
        questSetupScreen.classList.remove('active-screen');
        startBootSequence();
    });

    // 3. Tab Switching
    const tabBtns = document.querySelectorAll('.tab-btn:not(#logout-btn)');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // 4. Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('shadowSystemData');
        location.reload(); // Quick way to reset state
    });
}

// System Boot Logic
function startBootSequence() {
    bootScreen.classList.remove('hidden');
    
    const bootContainer = document.getElementById('boot-text-container');
    bootContainer.innerHTML = ''; // Clear previous
    
    const lines = [
        "> SYSTEM INITIALIZING...",
        "> CHECKING PLAYER VITALS...",
        "> BIOMETRIC SCAN CONFIRMED.",
        `> WELCOME, PLAYER ${playerData.name.toUpperCase()}.`
    ];

    lines.forEach((text, index) => {
        const p = document.createElement('p');
        p.className = 'boot-line';
        p.innerText = text;
        bootContainer.appendChild(p);
        
        setTimeout(() => {
            p.style.animation = `typeIn 0.3s forwards`;
        }, index * 600);
    });

    // Hide boot screen and render UI
    setTimeout(() => {
        bootScreen.classList.add('fade-out');
        setTimeout(() => {
            bootScreen.classList.add('hidden');
            bootScreen.classList.remove('fade-out');
            renderMainUI();
            systemUI.classList.remove('hidden');
        }, 1000);
    }, (lines.length * 600) + 1000);
}

// Rendering Main UI Logic
function renderMainUI() {
    // Render Header Info
    document.getElementById('display-player-name').innerText = playerData.name.toUpperCase();
    document.getElementById('display-player-title').innerText = playerData.title;
    
    updateStatsUI();
    renderQuests();
}

function updateStatsUI() {
    document.getElementById('player-level').innerText = playerData.level;
    document.getElementById('stat-str').innerText = playerData.stats.str;
    document.getElementById('stat-agi').innerText = playerData.stats.agi;
    document.getElementById('stat-sen').innerText = playerData.stats.sen;
    document.getElementById('stat-vit').innerText = playerData.stats.vit;
    document.getElementById('stat-int').innerText = playerData.stats.int;
}

function renderQuests() {
    const list = document.getElementById('dynamic-quest-list');
    list.innerHTML = ''; // Clear existing
    
    playerData.quests.forEach(quest => {
        const item = document.createElement('div');
        item.className = 'quest-item';
        
        // Calculate increment step based on target to make clicking manageable
        // e.g. if target is 100, increment by 20. If target is 10, increment by 2.
        const increment = Math.max(1, Math.ceil(quest.target / 5));

        let timeStr = "";
        if (quest.hours > 0 || quest.mins > 0) {
            let h = quest.hours > 0 ? `${quest.hours}h ` : "";
            let m = quest.mins > 0 ? `${quest.mins}m` : "";
            timeStr = ` <span style="color: var(--text-dim); font-size: 0.8rem; margin-left: 8px;">⏱️ ${h}${m}</span>`;
        }

        item.innerHTML = `
            <div class="quest-info">
                <span class="quest-name">${quest.name}${timeStr}</span>
                <span class="quest-progress" id="prog-${quest.id}">${quest.current}/${quest.target}</span>
            </div>
            <button class="quest-action-btn" onclick="progressQuest('${quest.id}', ${increment})" ${playerData.questCompleted || quest.current >= quest.target ? 'disabled' : ''}>Train</button>
        `;
        list.appendChild(item);
    });

    if (playerData.questCompleted) {
        document.getElementById('quest-complete-msg').classList.remove('hidden');
        document.getElementById('quest-complete-msg').innerHTML = '<p class="text-dim">Rewards Claimed.</p>';
    }
}

// Quest Action Logic
window.progressQuest = function(questId, incrementAmount) {
    if (playerData.questCompleted) return;

    const quest = playerData.quests.find(q => q.id === questId);
    if (quest && quest.current < quest.target) {
        quest.current += incrementAmount;
        if (quest.current > quest.target) quest.current = quest.target;
        
        document.getElementById(`prog-${quest.id}`).innerText = `${quest.current}/${quest.target}`;
        
        // Update the button state
        if (quest.current >= quest.target) {
            event.target.disabled = true;
            event.target.innerText = "Done";
        }

        saveData();
        checkAllQuests();
    }
}

function checkAllQuests() {
    let allDone = true;
    for (const quest of playerData.quests) {
        if (quest.current < quest.target) {
            allDone = false;
            break;
        }
    }

    if (allDone && !playerData.questCompleted) {
        document.getElementById('quest-complete-msg').classList.remove('hidden');
        document.getElementById('quest-complete-msg').innerHTML = `
            <p class="text-neon-blue">QUEST COMPLETED!</p>
            <button class="action-btn claim-btn mt-4" onclick="claimReward()">CLAIM REWARD</button>
        `;
        showNotification('DAILY QUEST COMPLETED', 'Rewards are ready to be claimed.');
    }
}

window.claimReward = function() {
    playerData.questCompleted = true;
    
    // Hide complete message
    document.getElementById('quest-complete-msg').innerHTML = '<p class="text-dim">Rewards Claimed.</p>';
    
    // Level up!
    playerData.level++;
    
    // Increase stats randomly or fixed (let's do +2 to all)
    for (const key in playerData.stats) {
        playerData.stats[key] += 2;
    }

    saveData();
    updateStatsUI();

    // Show Level Up Notification
    showNotification('LEVEL UP!', `You are now Level ${playerData.level}.`);
}

// Notification System
function showNotification(title, desc) {
    const container = document.getElementById('notification-container');
    
    const notif = document.createElement('div');
    notif.className = 'system-notification';
    notif.innerHTML = `
        <div class="notif-title">[ SYSTEM MESSAGE ]</div>
        <div class="notif-title" style="font-size: 1.5rem; margin-top: 5px;">${title}</div>
        <div class="notif-desc">${desc}</div>
    `;
    
    container.appendChild(notif);

    setTimeout(() => {
        if (notif.parentNode) {
            notif.parentNode.removeChild(notif);
        }
    }, 3500);
}