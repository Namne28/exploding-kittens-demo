import { GameEngine } from './GameEngine.js';

const game = new GameEngine();
let logs: string[] = [];

function addLog(msg: string) {
    logs.unshift(msg);
    if (logs.length > 10) logs.pop();
}

function init() {
    game.initializeGame(['Alice', 'Bob', 'Charlie']);
    addLog('Ván chơi bắt đầu với 3 người: Alice, Bob, Charlie');
    render();
}

function handleDraw() {
    try {
        const state = game.getState();
        const currentPlayer = state.players[state.currentPlayerIndex]!;
        game.resolveDrawAction(currentPlayer.id);
        addLog(`${currentPlayer.name} rút bài.`);
        render();
    } catch (e: any) {
        addLog(`Lỗi: ${e.message}`);
        alert(e.message);
    }
}

function handlePlayCard(cardId: string) {
    try {
        const state = game.getState();
        const currentPlayer = state.players[state.currentPlayerIndex]!;
        game.playCard(currentPlayer.id, cardId);
        addLog(`${currentPlayer.name} đánh 1 thẻ bài.`);
        render();
    } catch (e: any) {
        addLog(`Lỗi: ${e.message}`);
        alert(e.message);
    }
}

function render() {
    const state = game.getState();
    const app = document.getElementById('app')!;
    
    if (state.status === 'FINISHED') {
        app.innerHTML = `
            <div class="panel" style="text-align: center;">
                <h1 style="color: #10b981; font-size: 3rem;">VÁN CHƠI KẾT THÚC</h1>
                <h2>Người chiến thắng: ${state.players.find(p => p.id === state.winnerId)?.name} 🎉</h2>
                <button class="btn" onclick="location.reload()">Chơi Lại</button>
            </div>
        `;
        return;
    }

    const currentPlayer = state.players[state.currentPlayerIndex]!;
    const opponents = state.players.filter(p => p.id !== currentPlayer.id);

    app.innerHTML = `
        <div class="game-board">
            <!-- Trạng thái -->
            <div class="status-bar">
                Đến lượt của: <strong>${currentPlayer.name}</strong> | Lượt rút bắt buộc: ${state.pendingDrawCount}
            </div>

            <!-- Đối thủ -->
            <div class="panel opponents">
                ${opponents.map(p => `
                    <div class="opponent-card ${p.isEliminated ? 'eliminated' : ''}">
                        <h3>${p.name}</h3>
                        <div>${p.isEliminated ? '💀 Đã chết' : `🎴 ${p.hand.length} lá`}</div>
                    </div>
                `).join('')}
            </div>

            <!-- Bàn giữa -->
            <div class="center-table">
                <div class="deck-container">
                    <div class="deck" id="deck">Rút Bài<br/>(${state.deck.length})</div>
                </div>
                <div class="discard-container">
                    <div class="card ${state.discardPile.length ? state.discardPile[state.discardPile.length - 1]!.type : ''}" style="cursor: default;">
                        <div class="card-title">Bài Bỏ</div>
                        <div>${state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1]!.name : 'Trống'}</div>
                    </div>
                </div>
            </div>

            <!-- Bài của người hiện tại -->
            <div class="panel">
                <h2>Bài của bạn (${currentPlayer.name})</h2>
                <div class="player-hand">
                    ${currentPlayer.hand.map(card => `
                        <div class="card ${card.type}" data-id="${card.id}">
                            <div class="card-title">${card.name}</div>
                            <small>${card.type}</small>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Logs -->
            <div class="panel logs">
                ${logs.map(l => `<div>${l}</div>`).join('')}
            </div>
        </div>
    `;

    // Attach events
    document.getElementById('deck')?.addEventListener('click', handleDraw);
    document.querySelectorAll('.player-hand .card').forEach(el => {
        el.addEventListener('click', () => handlePlayCard((el as HTMLElement).dataset.id!));
    });
}

// Make init global just in case, though Vite module usually isolated
(window as any).init = init;
init();
