import { UIManager } from './UIManager.js';
import { BoardService } from './boardFacade/BoardService.js';
import { GameState, MonopolyGame } from './MonopolyGame.js';
import { PropertyManager } from './PropertyManager.js';
import { CardDirector } from './CardsBuilder/CardDirector.js';
import { ChanceCardBuilder, CommunityCardBuilder } from './CardsBuilder/CardBuilder.js';
import { communityCards, chanceCards } from './CardsBuilder/luckCardsData.js';


export class CellActionManager {
    private chanceButton: HTMLButtonElement | null = null;
    private cardDisplay: HTMLElement | null = null;

    constructor(
        private game: MonopolyGame,  
        private ui: UIManager,
        private boardService: BoardService, 
        private property: PropertyManager,
        private director = new CardDirector(),
        private chanceBuilder = new ChanceCardBuilder(),
        private communityBuilder = new CommunityCardBuilder()
    ) {
        this.cacheElements();
    }

    private cacheElements(): void {
        this.chanceButton = document.getElementById('chance-button') as HTMLButtonElement;
        this.cardDisplay = document.getElementById('card-display');
    }

    get currentPlayer() {
        const index = this.game.currentPlayerIndex;
        if (index === undefined || !this.game.players[index]) {
            console.error("Current player index is invalid:", index);
            return this.game.players[0];
        }
        return this.game.players[index];
    }
    public handleCommunityChest(): void {
        const card = communityCards[Math.floor(Math.random() * communityCards.length)];
        const player = this.currentPlayer;
        
        if (!player || !card) return;
    
        this.ui.showCard("Общинна скарбниця", card.description, "#007bd8");
        this.game.changePlayerBalance(this.game.currentPlayerIndex, card.value);
    
        this.setupCardDisplay(() => {
            this.game.gameState = player.balance >= 0 ? GameState.DECISION : GameState.BANKRUPTCY;
            this.game.updateControlButtons();
        });
    }
    public handleChance(): void {
        const card = chanceCards[Math.floor(Math.random() * chanceCards.length)];
        const player = this.currentPlayer;
        
        if (!player || !card) return;
    
        this.ui.showCard("Шанс", card.description, "#e9162d");
        player.position = card.value; 
        
        this.ui.updateTokenPosition(
            this.game.currentPlayerIndex, 
            this.boardService.getPosition(player.position)
        );
        
        this.setupCardDisplay(() => this.processCellAction(player.position));
    }

    private setupCardDisplay(callback: () => void): void {
        if (this.chanceButton) {
            this.chanceButton.onclick = () => {
                if (this.cardDisplay) {
                    this.cardDisplay.style.display = 'none';
                }
                callback();
            };
        }
    }

    public processCellAction(cellIndex: number): void {
        const player = this.currentPlayer;
        const cell = this.boardService.getCell(cellIndex);
        
        if (!player || !cell) return;

        if ( cell.type === 'jail') {
            player.position = BoardService.JAIL_POSITION;
            const coords = this.boardService.getPosition(BoardService.JAIL_POSITION);
            player.inJail = true;
            player.jailAttempts = 0;
            this.ui.updateTokenPosition(this.game.currentPlayerIndex, coords);
            this.ui.addToLog(player.name, "відправляється у в'язницю!");
            this.game.jailManager.ableJailWindow(this.game.currentPlayerIndex);
            return; 
        }
    
        if (cell.type === 'property' || cell.type === 'railway' || cell.type === 'business') {
            if (cell.ownerIndex !== undefined && cell.ownerIndex !== -1) {
            
                if (cell.ownerIndex !== player.id) {
                    const owner = this.game.players[cell.ownerIndex];
                    
                    this.game.rentManager.payingRent(player, cell);
                    this.game.gameState = GameState.DECISION;
                } else {
                    this.game.gameState = GameState.DECISION;
                }
    
            } else {
                this.property.ableBuyingWindow(cellIndex, this.game.currentPlayerIndex);
                return;
            }
        } else {
            this.game.gameState = GameState.DECISION;
        }
        
        this.game.updateControlButtons();
    }

    
    public onCellClick(index: number) {

        const player = this.game.players[this.game.currentPlayerIndex];
        const cell = this.boardService.getCell(index);
        const boardElement = document.querySelector('.game-board');

        if (!player || !cell) return;

        const resetSelectionMode = () => {
            this.game.gameState = GameState.DECISION;
            document.querySelector('.game-board')?.classList.remove('selecting-mode');
            this.game.updateControlButtons();
        };

        switch (this.game.gameState) {
            case GameState.DEAL_SELECT_OWN:
                this.property.handleDealOwnSelection(index, cell, resetSelectionMode);
                break;
            case GameState.DEAL_SELECT_THEIR:
                this.property.handleDealTheirSelection(index, cell, resetSelectionMode);
                break;
    
            case GameState.SELECTING_FOR_BUY:
                this.property.handleHouseBuying(index, cell, player, resetSelectionMode);
                break;
    
            case GameState.SELECTING_FOR_SELL:
                this.property.handleHouseSelling(index, cell, player, resetSelectionMode);
                break;
    
            case GameState.SELECTING_FOR_SELL_PROPERTY:
                this.property.handlePropertySelling(index, cell, player, resetSelectionMode);
                break;
        }
    }
}