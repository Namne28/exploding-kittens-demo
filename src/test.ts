import { GameEngine } from './GameEngine.js';

function logState(game: GameEngine) {
    const state = game.getState();
    console.log(`\n--- Game Status: ${state.status} ---`);
    console.log(`Pending Draws: ${state.pendingDrawCount}`);
    
    if (state.status === 'FINISHED') {
        console.log(`\n🎉🎉🎉 WINNER IS: ${state.winnerId} 🎉🎉🎉\n`);
        return;
    }

    const currentPlayer = state.players[state.currentPlayerIndex]!;
    console.log(`Current Player: ${currentPlayer.name} (ID: ${currentPlayer.id})`);

    state.players.forEach(p => {
        const handSummary = p.hand.reduce((acc, card) => {
            acc[card.type] = (acc[card.type] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        
        console.log(`- ${p.name} [${p.isEliminated ? 'ELIMINATED' : 'ALIVE'}] | Hand: ${p.hand.length} cards =>`, handSummary);
    });
}

function runSimulation() {
    console.log("🚀 Bắt đầu khởi tạo ván chơi");
    const game = new GameEngine();
    
    // Use Case 1: Initialize Game
    game.initializeGame(['Alice', 'Bob', 'Charlie']);
    logState(game);

    // Vòng lặp mô phỏng lượt chơi
    for (let turn = 1; turn <= 15; turn++) {
        const state = game.getState();
        if (state.status === 'FINISHED') break;

        const currentPlayer = state.players[state.currentPlayerIndex]!;
        console.log(`\n▶️ Lượt ${turn}: Đến lượt ${currentPlayer.name}`);

        // Use Case 2: Play Turn (simulate drawing a card if no SKIP/ATTACK played)
        // Check if player has ATTACK or SKIP
        const attackCardIndex = currentPlayer.hand.findIndex(c => c.type === 'ATTACK');
        const skipCardIndex = currentPlayer.hand.findIndex(c => c.type === 'SKIP');

        if (attackCardIndex !== -1) {
            console.log(`-> ${currentPlayer.name} dùng thẻ ATTACK!`);
            game.playCard(currentPlayer.id, currentPlayer.hand[attackCardIndex]!.id);
        } else if (skipCardIndex !== -1) {
            console.log(`-> ${currentPlayer.name} dùng thẻ SKIP!`);
            game.playCard(currentPlayer.id, currentPlayer.hand[skipCardIndex]!.id);
        } else {
            console.log(`-> ${currentPlayer.name} kết thúc lượt bằng cách rút bài.`);
            
            // Use Case 3: Resolve Draw Action
            const draws = state.pendingDrawCount;
            for (let i = 0; i < draws; i++) {
                if (currentPlayer.isEliminated) break;
                if (state.deck.length === 0) break;
                
                console.log(`   - ${currentPlayer.name} đang rút bài...`);
                game.resolveDrawAction(currentPlayer.id);
            }
        }

        logState(game);
    }
}

runSimulation();
