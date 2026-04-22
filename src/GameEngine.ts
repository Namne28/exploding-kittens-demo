import { CardType, GameStatus } from './models.js';
import type { Card, GameState, Player } from './models.js';
import type { GameStateUpdatePayload, ClientPlayer } from './events.js';

export class GameEngine {
    private state: GameState;

    constructor() {
        this.state = {
            status: GameStatus.PENDING,
            players: [],
            deck: [],
            discardPile: [],
            currentPlayerIndex: 0,
            pendingDrawCount: 1,
            winnerId: null
        };
    }

    public getState(): GameState {
        return this.state;
    }

    // Tạo payload GAME_STATE_UPDATE an toàn (ẩn bài của người khác)
    public getSanitizedState(requestingPlayerId: string): GameStateUpdatePayload {
        const safePlayers: ClientPlayer[] = this.state.players.map((p: Player) => {
            const isMe = p.id === requestingPlayerId;
            return {
                id: p.id,
                name: p.name,
                handCount: p.hand.length,
                ...(isMe ? { hand: p.hand } : {}), // Chỉ trả về bài thật nếu là chính người đó
                isEliminated: p.isEliminated
            };
        });

        return {
            players: safePlayers,
            deckCount: this.state.deck.length, // Trả về số lượng bài thay vì mảng bài thật
            discardPile: this.state.discardPile,
            currentPlayerId: this.state.players[this.state.currentPlayerIndex]!.id
        };
    }

    // Use Case: Initialize Game
    public initializeGame(playerNames: string[]): void {
        if (playerNames.length < 2 || playerNames.length > 5) {
            throw new Error("Số người chơi không hợp lệ (2-5)");
        }

        // Initialize players
        this.state.players = playerNames.map((name, index) => ({
            id: `p_${index}`,
            name,
            hand: [],
            isEliminated: false
        }));

        // Generate base deck
        const baseDeck: Card[] = [];
        for (let i = 0; i < 40; i++) {
            baseDeck.push({ id: `c_norm_${i}`, type: CardType.NORMAL, name: 'Normal Cat' });
        }
        for (let i = 0; i < 4; i++) {
            baseDeck.push({ id: `c_atk_${i}`, type: CardType.ATTACK, name: 'Attack' });
            baseDeck.push({ id: `c_skip_${i}`, type: CardType.SKIP, name: 'Skip' });
        }

        // Shuffle base deck
        this.shuffle(baseDeck);

        // Deal 7 cards to each player
        for (const player of this.state.players) {
            for (let i = 0; i < 7; i++) {
                player.hand.push(baseDeck.pop()!);
            }
            // Add 1 DEFUSE
            player.hand.push({ id: `c_defuse_${player.id}`, type: CardType.DEFUSE, name: 'Defuse' });
        }

        // Remaining DEFUSE cards (up to 6 total in game)
        for (let i = 0; i < 2; i++) {
            baseDeck.push({ id: `c_defuse_extra_${i}`, type: CardType.DEFUSE, name: 'Defuse' });
        }

        // Add (n-1) EXPLODING_KITTEN
        for (let i = 0; i < this.state.players.length - 1; i++) {
            baseDeck.push({ id: `c_ek_${i}`, type: CardType.EXPLODING_KITTEN, name: 'Exploding Kitten' });
        }

        // Shuffle again
        this.shuffle(baseDeck);
        this.state.deck = baseDeck;

        // Random first player
        this.state.currentPlayerIndex = Math.floor(Math.random() * this.state.players.length);
        this.state.status = GameStatus.IN_PROGRESS;
        this.state.pendingDrawCount = 1;
    }

    // Use Case: Play Turn
    public playCard(playerId: string, cardId: string, targetPlayerId?: string): void {
        this.checkGameStatus();
        const player = this.getPlayer(playerId);
        this.checkIsPlayerTurn(player);

        const cardIndex = player.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) {
            throw new Error("Thẻ không tồn tại trên tay");
        }

        const card = player.hand[cardIndex]!;

        if (card.type === CardType.ATTACK) {
            this.state.pendingDrawCount = (this.state.pendingDrawCount === 1 ? 0 : this.state.pendingDrawCount) + 2;
            player.hand.splice(cardIndex, 1);
            this.state.discardPile.push(card);
            this.endTurn();
            return;
        }

        if (card.type === CardType.SKIP) {
            this.state.pendingDrawCount--;
            player.hand.splice(cardIndex, 1);
            this.state.discardPile.push(card);
            if (this.state.pendingDrawCount <= 0) {
                 this.endTurn();
            }
            return;
        }

        // NOPE and other cards logic would be here
        
        // Discard normal card
        player.hand.splice(cardIndex, 1);
        this.state.discardPile.push(card);
    }

    // Use Case: Resolve Draw Action
    public resolveDrawAction(playerId: string): void {
        this.checkGameStatus();
        const player = this.getPlayer(playerId);
        this.checkIsPlayerTurn(player);

        if (this.state.deck.length === 0) {
            throw new Error("Hết bài trong bộ bài");
        }

        const drawnCard = this.state.deck.pop()!;
        
        if (drawnCard.type === CardType.EXPLODING_KITTEN) {
            const defuseIndex = player.hand.findIndex(c => c.type === CardType.DEFUSE);
            if (defuseIndex !== -1) {
                // Has Defuse
                const defuseCard = player.hand.splice(defuseIndex, 1)[0]!;
                this.state.discardPile.push(defuseCard);
                // Put EK back anywhere (random position for now)
                const insertIndex = Math.floor(Math.random() * (this.state.deck.length + 1));
                this.state.deck.splice(insertIndex, 0, drawnCard);
            } else {
                // No Defuse -> Eliminated
                player.isEliminated = true;
                this.state.discardPile.push(drawnCard);
            }
        } else {
            // Normal card
            player.hand.push(drawnCard);
        }

        this.state.pendingDrawCount--;

        if (this.state.pendingDrawCount <= 0 || player.isEliminated) {
            this.endTurn();
        }
    }

    private endTurn() {
        const activePlayers = this.state.players.filter(p => !p.isEliminated);
        if (activePlayers.length === 1) {
            this.state.status = GameStatus.FINISHED;
            this.state.winnerId = activePlayers[0]!.id;
            return;
        }

        // Find next active player
        do {
            this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;
        } while (this.state.players[this.state.currentPlayerIndex]!.isEliminated);

        if (this.state.pendingDrawCount <= 0) {
            this.state.pendingDrawCount = 1;
        }
    }

    private checkGameStatus() {
        if (this.state.status !== GameStatus.IN_PROGRESS) {
            throw new Error("Ván chơi không ở trạng thái đang diễn ra");
        }
    }

    private getPlayer(playerId: string): Player {
        const player = this.state.players.find(p => p.id === playerId);
        if (!player) throw new Error("Không tìm thấy người chơi");
        return player;
    }

    private checkIsPlayerTurn(player: Player) {
        if (this.state.players[this.state.currentPlayerIndex]!.id !== player.id) {
            throw new Error("Chưa đến lượt của người chơi này");
        }
    }

    private shuffle(array: any[]) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
}
