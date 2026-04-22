export enum CardType {
    EXPLODING_KITTEN = 'EXPLODING_KITTEN',
    DEFUSE = 'DEFUSE',
    ATTACK = 'ATTACK',
    SKIP = 'SKIP',
    NOPE = 'NOPE',
    NORMAL = 'NORMAL'
}

export interface Card {
    id: string;
    type: CardType;
    name: string;
}

export interface Player {
    id: string;
    name: string;
    hand: Card[];
    isEliminated: boolean;
}

export enum GameStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    FINISHED = 'FINISHED'
}

export interface GameState {
    status: GameStatus;
    players: Player[];
    deck: Card[];
    discardPile: Card[];
    currentPlayerIndex: number;
    pendingDrawCount: number;
    winnerId: string | null;
}
