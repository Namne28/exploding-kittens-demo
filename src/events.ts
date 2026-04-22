import type { Card } from './models.js';

export enum ClientEvent {
    PLAYER_ACTION_PLAY = 'PLAYER_ACTION_PLAY',
    PLAYER_ACTION_DRAW = 'PLAYER_ACTION_DRAW',
    PLAYER_ACTION_NOPE = 'PLAYER_ACTION_NOPE',
    PLAYER_ACTION_DEFUSE = 'PLAYER_ACTION_DEFUSE'
}

export enum ServerEvent {
    GAME_STATE_UPDATE = 'GAME_STATE_UPDATE',
    TURN_CHANGED = 'TURN_CHANGED',
    CARD_PLAYED_EFFECT = 'CARD_PLAYED_EFFECT',
    PLAYER_ELIMINATED = 'PLAYER_ELIMINATED',
    GAME_OVER = 'GAME_OVER',
    ERROR_MESSAGE = 'ERROR_MESSAGE'
}

// 1. Cấu trúc chung (The Base Envelope)
export interface BaseEnvelope<T> {
    type: ClientEvent | ServerEvent;
    timestamp: number;
    sequence?: number; // Chống mất gói tin
    payload: T;
}

// ==========================================
// A. Client → Server Payloads
// ==========================================
export interface PlayActionPayload {
    cardId: string;
    targetPlayerId?: string;
}

export interface DrawActionPayload {}

export interface NopeActionPayload {
    targetCardId: string;
}

export interface DefuseActionPayload {
    cardId: string;
    position: number;
}

// ==========================================
// B. Server → Client Payloads
// ==========================================

// Player representation for Client (Hạn chế dữ liệu nhạy cảm)
export interface ClientPlayer {
    id: string;
    name: string;
    handCount: number; // Chỉ gửi số lượng bài cho người khác
    hand?: Card[];     // Chỉ gửi mảng bài thật nếu đây là tài khoản của chính user đó
    isEliminated: boolean;
}

export interface GameStateUpdatePayload {
    players: ClientPlayer[];
    deckCount: number;
    discardPile: Card[];
    currentPlayerId: string;
}

export interface TurnChangedPayload {
    nextPlayerId: string;
    timeRemaining: number;
}

export interface CardPlayedEffectPayload {
    playerId: string;
    cardType: string;
    targetId?: string;
    message?: string;
}

export interface PlayerEliminatedPayload {
    playerId: string;
}

export interface GameOverPayload {
    winnerId: string;
    reason: string;
}

export interface ErrorMessagePayload {
    code: string;
    message: string;
}
