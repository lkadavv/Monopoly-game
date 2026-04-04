import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { boardCells } from './cellsData.js';
import { DiceManager } from './dice.js';
import { communityCards, chanceCards } from './luckCardsData.js';
import { HousePricingContext } from './HousePriceLogic.js';
import { HouseManager } from './HouseManager.js';
import { Rent } from './Rent.js';

// Стан
export enum GameState {
    WAITING_FOR_ROLL, 
    MOVING,           
    DECISION,         
    SELECTING_FOR_BUY, 
    SELECTING_FOR_SELL 
}

export class MonopolyGame {
    private players: Player[] = [];
    private rentManager: Rent;
    private gameState: GameState = GameState.WAITING_FOR_ROLL;
    private currentPlayerIndex = 0;
    private cellOwners: (number | null)[] = new Array(40).fill(null);
    private ui = new UIManager();
    private dice = new DiceManager();
    private colors = ['#007bd8', '#ffdb28', '#e9162d', '#f28200', '#1fb819', '#00e1da', '#8f2be7', '#fb4fd9'];
    private lastRollWasDouble = false;

    constructor() {
        this.init();
        this.setupEventListeners();
        this.setupHouseControls(); 
        this.rentManager = new Rent(this.players, this.ui);
    }

    private init() {
        const rawData = localStorage.getItem('monopolyPlayers');
        const names: string[] = rawData ? JSON.parse(rawData) : [];
        
        if (names.length === 0) {
            window.location.href = 'index.html';
            return;
        }
        this.players = names.map((name, i) => new Player(i, name, this.colors[i] ?? '#ccc', 0, false));
    
        this.ui.setBuyingWindowActive(false); 
        this.ui.setJailWindowActive(false); 
        this.ui.renderPlayerCards(this.players);
        
        const startCoords = this.getGridPosition(0);
        this.ui.createCellsUI();
        this.ui.createTokensUI(this.players, startCoords); 
        this.ui.updateUIBalances(this.players.map(p => p.balance));
        
        this.updateControlButtons();
    }

    private setupEventListeners() {
        const rollBtn = document.querySelector('.roll');
        rollBtn?.addEventListener('click', async () => {
            if (this.gameState !== GameState.WAITING_FOR_ROLL) return;
        
            const player = this.players[this.currentPlayerIndex];
            if (!player) return;
        
            if (player.inJail) {
                this.ableJailWindow(this.currentPlayerIndex);
                return; 
            }
            this.executeNormalMove();
        });
        document.querySelectorAll('.cell').forEach(cellEl => {
            cellEl.addEventListener('click', () => {
                const index = parseInt(cellEl.getAttribute('data-index') || "0");
                this.handleCellSelectionHouseBuying(index);
            });
        });
    }

    private setupHouseControls() {
        const buyBtn = document.getElementById('buyHouseBtn');
        const sellBtn = document.getElementById('sellHouseBtn');
        const endBtn = document.getElementById('endTurnBtn');
        const boardElement = document.querySelector('.game-board');
    
        buyBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION) {
                this.gameState = GameState.SELECTING_FOR_BUY;
                boardElement?.classList.add('selecting-mode');
                this.ui.addToLog("СИСТЕМА", "Оберіть клітинку для КУПІВЛІ");
                this.updateControlButtons();
            }
        });
    
        sellBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION) {
                this.gameState = GameState.SELECTING_FOR_SELL;
                boardElement?.classList.add('selecting-mode');
                this.ui.addToLog("СИСТЕМА", "Оберіть клітинку для ПРОДАЖУ");
                this.updateControlButtons();
            }
        });

        endBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION) {
                this.endTurn();
            }
        });
    }

    private updateControlButtons() {
        const rollBtn = document.querySelector('.roll') as HTMLButtonElement;
        const buyBtn = document.getElementById('buyHouseBtn') as HTMLButtonElement;
        const sellBtn = document.getElementById('sellHouseBtn') as HTMLButtonElement;
        const endBtn = document.getElementById('endTurnBtn') as HTMLButtonElement;

        if (rollBtn) rollBtn.disabled = this.gameState !== GameState.WAITING_FOR_ROLL;
        if (buyBtn) buyBtn.disabled = this.gameState !== GameState.DECISION;
        if (sellBtn) sellBtn.disabled = this.gameState !== GameState.DECISION;
        if (endBtn) endBtn.disabled = this.gameState !== GameState.DECISION;

        buyBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_BUY);
        sellBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_SELL);
    }

    private async executeNormalMove() {
        this.gameState = GameState.MOVING;
        this.updateControlButtons();
        this.dice.setEnabled(false);

        const result = await this.dice.roll();
        this.lastRollWasDouble = result.isDouble;
        const player = this.players[this.currentPlayerIndex];
        
        this.ui.addToLog(player!.name, `викинув ${result.total}`);
        await this.handlePlayerMove(result.total);
    }

    public async handlePlayerMove(steps: number) {
        const player = this.players[this.currentPlayerIndex];
        if (!player) return;

        for (let i = 0; i < steps; i++) {
            player.position = (player.position + 1) % 40;
            if (player.position === 0) this.payingPerLap(this.currentPlayerIndex); 
            
            const coords = this.getGridPosition(player.position);
            this.ui.updateTokenPosition(this.currentPlayerIndex, coords);
            await new Promise(r => setTimeout(r, 400));
        }

        const finalPos = player.position;
        const cell = boardCells[finalPos];

        if (cell && (cell.type === 'property' || cell.type === 'railway' || cell.type === 'business')) {
            if (cell.ownerIndex !== undefined) {
                if (cell.ownerIndex !== player.id) {
                    this.rentManager.payingRent(player, cell);
                }
            } 
            else {
                this.ableBuyingWindow(finalPos, this.currentPlayerIndex);
            }
        }

        if (cell && cell.type === 'chance') return this.handleChance();
        if (cell && cell.type === 'community') return this.handleCommunityChest();
        this.processCellAction(finalPos);
    }

    private payingPerLap(playerIndex: number) {
            const player = this.players[playerIndex];
            if (!player) return;
    
            player.balance += 200;
            this.ui.updateUIBalances(this.players.map(p => p.balance));
            this.ui.addToLog(player.name, ` + 200 UAH за коло`);
    }

    private processCellAction(cellIndex: number) {
        const player = this.players[this.currentPlayerIndex];
        const cell = boardCells[cellIndex];
        if (!player || !cell) return;
    
        if (cellIndex === 30 || cell.type === 'jail') {
            player.position = 10;
            player.inJail = true;
            player.jailAttempts = 0;
            this.ui.updateTokenPosition(this.currentPlayerIndex, this.getGridPosition(10));
            this.ui.addToLog(player.name, "відправляється у в'язницю!");
            this.ableJailWindow(this.currentPlayerIndex);
            return; 
        }
    
        if (cell.type === 'property' || cell.type === 'railway' || cell.type === 'business') {
            if (cell.ownerIndex !== undefined) {
                if (cell.ownerIndex !== player.id) {
                    this.rentManager.payingRent(player, cell);
                    this.gameState = GameState.DECISION;
                } else {
                    this.gameState = GameState.DECISION;
                }
            } else {
                this.ableBuyingWindow(cellIndex, this.currentPlayerIndex);
                return;
            }
        } else {
            this.gameState = GameState.DECISION;
        }
    
        this.updateControlButtons();
    }

    private handleCellSelectionHouseBuying(index: number) {
        const player = this.players[this.currentPlayerIndex];
        const cell = boardCells[index] as any;
        const boardElement = document.querySelector('.game-board');

        if (!player || !cell || cell.type !== 'property') {
            return; 
        }

        const resetSelectionMode = () => {
            this.gameState = GameState.DECISION;
            boardElement?.classList.remove('selecting-mode');
            this.updateControlButtons();
        };
    
        if (this.gameState === GameState.SELECTING_FOR_BUY) {
            const check = HouseManager.canBuild(player, cell, Object.values(boardCells));
            
            if (check.success) {
                const price = HousePricingContext.getPrice(index);
                if (player.balance >= price) {
                    player.balance -= price;
                    cell.houses = (cell.houses || 0) + 1;
                    this.ui.drawHouse(index, cell.houses);
                    this.ui.updateUIBalances(this.players.map(p => p.balance));
                    this.ui.addToLog(player.name, `Має дім на ${cell.name}`);
                } else {
                    this.ui.addToLog(player.name, `Недостатньо коштів`);
                }
            } else {
                this.ui.addToLog("СИСТЕМА", `${check.msg}`);
            }
            resetSelectionMode();
        }
    
        else if (this.gameState === GameState.SELECTING_FOR_SELL) {
            const check = HouseManager.canSell(player, cell, Object.values(boardCells));
            
            if (check.success) {
                const refund = HousePricingContext.getPrice(index) * 0.5;
                player.balance += refund;
                cell.houses -= 1;
                this.ui.drawHouse(index, cell.houses);
                this.ui.updateUIBalances(this.players.map(p => p.balance));
                this.ui.addToLog(player.name, `Продано дім на ${cell.name}`);
            } else {
                this.ui.addToLog("СИСТЕМА", `${check.msg}`);
            }
            resetSelectionMode();
        }
    }

    private ableBuyingWindow(cellIndex: number, buyerIndex: number) {
        const cell = boardCells[cellIndex];
        const player = this.players[buyerIndex];
        this.ui.setBuyingWindowActive(true);

        if(!cell || !player){
            return;
        }

        const container = document.querySelector('.container-2');
        let agreeBtn = container?.querySelector('.agree') as HTMLButtonElement;
        let disagreeBtn = container?.querySelector('.disagree') as HTMLButtonElement;

        const handleAgree = () => {
            if (player.balance >= cell.price) {
                player.balance -= cell.price;
                cell.ownerIndex = buyerIndex;
                if (!player.properties) player.properties = [];
                    player.properties.push(cell);
                this.ui.createOwnerMarker(cellIndex, buyerIndex, player.color, this.getGridPosition(cellIndex));
                this.ui.updateUIBalances(this.players.map(p => p.balance));
                this.ui.addToLog(player.name, `купив ${cell.name}`);
            }
            this.finishBuying();
        };

        const handleDisagree = () => {
            this.ui.addToLog(player.name, `відмовився від ${cell.name}`);
            this.finishBuying();
        };

        agreeBtn.onclick = handleAgree;
        disagreeBtn.onclick = handleDisagree;
    }

    private finishBuying() {
        this.ui.setBuyingWindowActive(false);
        this.gameState = GameState.DECISION;
        this.updateControlButtons();
    }

    private endTurn() {
        const player = this.players[this.currentPlayerIndex];
        if(!player){return;}

        if (this.lastRollWasDouble) {
            this.ui.addToLog(player.name, "Дубль! Кидайте ще раз");
            this.gameState = GameState.WAITING_FOR_ROLL;
            this.lastRollWasDouble = false;
        } else {
            this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
            this.gameState = GameState.WAITING_FOR_ROLL;
        }
        this.dice.setEnabled(true);
        this.updateControlButtons();
    }

    private handleCommunityChest() {
        const card = communityCards[Math.floor(Math.random() * communityCards.length)];
        const player = this.players[this.currentPlayerIndex];
        this.ui.showCard("ШАНС", card!.description, "#007bd8");
        player!.balance += card!.amount;
        this.ui.updateUIBalances(this.players.map(p => p.balance));

        (document.getElementById('chance-button'))!.onclick = () => {
            document.getElementById('card-display')!.style.display = 'none'; 
            this.gameState = GameState.DECISION;
            this.updateControlButtons();
        };
    }

    private handleChance() {
        const card = chanceCards[Math.floor(Math.random() * chanceCards.length)];
        const player = this.players[this.currentPlayerIndex];
        if(!player){return;}
        this.ui.showCard("Общинна скарбниця", card!.description, "#e9162d");
        player!.position = card!.targetCellIndex;
        this.ui.updateTokenPosition(this.currentPlayerIndex, this.getGridPosition(player.position));

        (document.getElementById('chance-button'))!.onclick = () => {
            document.getElementById('card-display')!.style.display = 'none'; 
            this.processCellAction(player!.position);
            
        }
    }
    private releasePlayer(player: Player) {
        player.inJail = false; 
        player.jailAttempts = 0;
        this.ui.setJailWindowActive(false); 
        
        this.dice.setEnabled(true); 
    }
    
    private async handleJailRoll(total: number, isDouble: boolean) {
        const player = this.players[this.currentPlayerIndex];
        if (!player) return;
    
        if (isDouble) {
            this.ui.addToLog(player.name, `ВИКИНУВ ДУБЛЬ! Виходить на волю.`);
            this.releasePlayer(player); 
            
            this.ui.addToLog(player.name, "Кидай кубики для ходу!");
            return; 
        }
    
        player.jailAttempts++;
        if (player.jailAttempts >= 4) {
            this.ui.addToLog(player.name, `Штраф 50 грн та вихід.`);
            player.balance -= 50;
            this.ui.updateUIBalances(this.players.map(p => p.balance));
            this.releasePlayer(player);
            
            await this.handlePlayerMove(total);
        } else {
            this.ui.addToLog(player.name, `Дубль не випав (спроба ${player.jailAttempts}/3)`);
            this.endTurn();
        }
    }
    private ableJailWindow(playerIndex: number) {
        const player = this.players[playerIndex];
        const container = document.querySelector('.container-jail');
        if (!player || !container) return;
    
        this.ui.setJailWindowActive(true);
        
        const oldAgree = container.querySelector('.agree') as HTMLButtonElement;
        const oldDisagree = container.querySelector('.disagree') as HTMLButtonElement;
        
        const newAgree = oldAgree.cloneNode(true) as HTMLButtonElement;
        const newDisagree = oldDisagree.cloneNode(true) as HTMLButtonElement;
        oldAgree.parentNode?.replaceChild(newAgree, oldAgree);
        oldDisagree.parentNode?.replaceChild(newDisagree, oldDisagree);
    
        newAgree.addEventListener('click', () => {
            if (player.balance >= 50) {
                player.balance -= 50;
                this.ui.updateUIBalances(this.players.map(p => p.balance));
                this.ui.addToLog(player.name, `заплатив 50 грн і виходить на наступному ходу`);
                
                this.releasePlayer(player);
                this.endTurn(); 
            } else {
                this.ui.addToLog(player.name, `недостатньо коштів!`);
            }
        }, { once: true });
    
        newDisagree.addEventListener('click', async () => {
            this.ui.setJailWindowActive(false);
            
            this.gameState = GameState.MOVING; 
            const result = await this.dice.roll();
            
            await this.handleJailRoll(result.total, result.isDouble);
        }, { once: true });
    }

    getGridPosition(cellIndex: number): { col: number, row: number } {
        const size = 11;
        if (cellIndex < 10) return { col: size - cellIndex, row: size };
        if (cellIndex < 20) return { col: 1, row: size - (cellIndex - 10) };
        if (cellIndex < 30) return { col: 1 + (cellIndex - 20), row: 1 };
        return { col: size, row: 1 + (cellIndex - 30) };
    }
}

(window as any).game = new MonopolyGame();