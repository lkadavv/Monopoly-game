import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { boardCells } from './cellsData.js';
import { DiceManager } from './dice.js';
import { communityCards, chanceCards } from './luckCardsData.js';
import { HousePricingContext } from './HousePriceLogic.js';
import { HouseManager } from './HouseManager.js';
import { Rent } from './Rent.js';
import { ExchangeCommand } from './ExchangeCommand';
import { BankruptcyManager } from './BankruptcyManager.js';
import { WinManager } from './WinManager.js';
import { SaveManager } from './SaveManager.js';

// Стан
export enum GameState {
    WAITING_FOR_ROLL, 
    MOVING,           
    DECISION,         
    SELECTING_FOR_BUY, 
    SELECTING_FOR_SELL,
    SELECTING_FOR_SELL_PROPERTY ,
    DEAL_SELECT_OWN,
    DEAL_SELECT_THEIR,
    BANKRUPTCY,
    GAME_OVER
}

export class MonopolyGame {
    private players: Player[] = [];
    private rentManager: Rent;
    private winManager: WinManager;
    private saveManager: SaveManager;
    public boardCells: any = boardCells;
    private gameState: GameState = GameState.WAITING_FOR_ROLL;
    private currentPlayerIndex = 0;
    private cellOwners: (number | null)[] = new Array(40).fill(null);
    private ui = new UIManager();
    private dice = new DiceManager();
    private colors = ['#007bd8', '#ffdb28', '#e9162d', '#f28200', '#1fb819', '#00e1da', '#8f2be7', '#fb4fd9'];
    private lastRollWasDouble = false;
    private bankruptcyManager: BankruptcyManager;
    private currentDeal: {
        senderIdx: number;
        receiverIdx: number | null;
        offeredCellIdx: number | null;
        requestedCellIdx: number | null;
    } = { 
        senderIdx: 0, 
        receiverIdx: null, 
        offeredCellIdx: null, 
        requestedCellIdx: null 
    };

    constructor() {
        this.init();
        this.setupEventListeners();
        this.setupHouseControls(); 
        this.rentManager = new Rent(this.players, this.ui, this)
        this.bankruptcyManager = new BankruptcyManager(this, this.ui);
        this.winManager = new WinManager(this, this.ui);
        this.saveManager = new SaveManager(this);
    
    document.getElementById('save-btn')?.addEventListener('click', () => this.saveManager.saveGame());
    document.getElementById('load-btn')?.addEventListener('click', () => {
        if (confirm("Завантажити збережену гру? Поточний прогрес буде втрачено.")) {
            this.saveManager.loadGame();
        }
    });
    }
    public getGameState(): GameState {
        return this.gameState;
    }
    public setGameState(newState: GameState) {
        this.gameState = newState;
        this.updateControlButtons();
    }
    
    public changePlayerBalance(playerIndex: number, amount: number) {
        const player = this.players[playerIndex];
        if (!player) return;
    
        player.balance += amount;
        this.ui.updateUIBalances(this.players.map(p => p.balance));
    
        if (player.balance < 0) {
            this.bankruptcyManager.checkFinancialCrisis(playerIndex, amount);
        } else {
            if (this.gameState === GameState.BANKRUPTCY) {
                this.gameState = GameState.WAITING_FOR_ROLL;
            }
        }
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
/*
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
*/
    private setupHouseControls() {
        const buyBtn = document.getElementById('buyHouseBtn');
        const sellBtn = document.getElementById('sellHouseBtn');
        const sellPropertyBtn = document.getElementById('sellPropertyBtn');
        const endBtn = document.getElementById('endTurnBtn');
        const boardElement = document.querySelector('.game-board');
        const dealBtn = document.getElementById('dealBtn');

            dealBtn?.addEventListener('click', () => {
                console.log("Кнопка натиснута, стан до:", this.gameState);
                
                if (this.gameState === GameState.DECISION) {
                    this.gameState = GameState.DEAL_SELECT_OWN;
                    
                    const board = document.querySelector('.game-board');
                    board?.classList.add('selecting-mode');
                    
                    this.ui.addToLog("СИСТЕМА", "Оберіть СВОЄ поле для обміну");
                    
                    this.currentDeal = { 
                        senderIdx: this.currentPlayerIndex, 
                        receiverIdx: null, 
                        offeredCellIdx: null, 
                        requestedCellIdx: null 
                    };
                    
                    this.updateControlButtons();
                }
            });
    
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

        sellPropertyBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION) {
                this.gameState = GameState.SELECTING_FOR_SELL_PROPERTY;
                boardElement?.classList.add('selecting-mode');
                this.ui.addToLog("СИСТЕМА", "Оберіть поле для ПРОДАЖУ");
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
        const sellPropertyBtn = document.getElementById('sellPropertyBtn') as HTMLButtonElement;
        const endBtn = document.getElementById('endTurnBtn') as HTMLButtonElement;
        const dealBtn = document.getElementById('dealBtn') as HTMLButtonElement;

        if (rollBtn) rollBtn.disabled = this.gameState !== GameState.WAITING_FOR_ROLL;
        if (buyBtn) buyBtn.disabled = this.gameState !== GameState.DECISION;
        if (sellBtn) sellBtn.disabled = this.gameState !== GameState.DECISION;
        if (sellPropertyBtn) sellPropertyBtn.disabled = this.gameState !== GameState.DECISION;
        if (endBtn) endBtn.disabled = this.gameState !== GameState.DECISION;
        if (dealBtn) dealBtn.disabled = this.gameState !== GameState.DECISION;

        buyBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_BUY);
        sellBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_SELL);
        sellPropertyBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_SELL_PROPERTY);
        dealBtn?.classList.toggle('active-mode', this.gameState === GameState.DEAL_SELECT_OWN || this.gameState === GameState.DEAL_SELECT_THEIR);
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

        if (cell && cell.type === 'chance') return this.handleChance();
        if (cell && cell.type === 'community') return this.handleCommunityChest();
        this.processCellAction(finalPos);
    }

    private payingPerLap(playerIndex: number) {
    const PayPerLap = 200;
            const player = this.players[playerIndex];
            if (!player) return;
    
    this.changePlayerBalance(playerIndex, PayPerLap);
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
        console.log("Клікнуто по індексу:", index) 

        const player = this.players[this.currentPlayerIndex];
        const cell = boardCells[index] as any;
        const boardElement = document.querySelector('.game-board');

        if (!player || !cell) return;

        const isDealState = this.gameState === GameState.DEAL_SELECT_OWN || this.gameState === GameState.DEAL_SELECT_THEIR;
        const isHouseState = this.gameState === GameState.SELECTING_FOR_BUY || this.gameState === GameState.SELECTING_FOR_SELL;
        const isPropertySellState = this.gameState === GameState.SELECTING_FOR_SELL_PROPERTY;
    
        if (!isHouseState && !isPropertySellState && !isDealState) return; 

        if (isPropertySellState && !['property', 'railway', 'business'].includes(cell.type)) return;
    
        const resetSelectionMode = () => {
            this.gameState = GameState.DECISION;
            boardElement?.classList.remove('selecting-mode');
            this.updateControlButtons();
        };
        
        if (!cell || index === undefined) {
            resetSelectionMode();
            return;
        }

        if (this.gameState === GameState.DEAL_SELECT_OWN) {
            if (cell.ownerIndex === this.currentPlayerIndex) {
                if ((cell.houses || 0) > 0) {
                    this.ui.addToLog("СИСТЕМА", "Поле з будинками не можна міняти!");
                    return;
                }
                this.currentDeal.offeredCellIdx = index;
                this.gameState = GameState.DEAL_SELECT_THEIR; 
                this.ui.addToLog("СИСТЕМА", `Ви віддаєте ${cell.name}. Тепер оберіть поле іншого гравця.`);
            } else {
                this.ui.addToLog("СИСТЕМА", "Це не ваше поле!");
                resetSelectionMode();
            }
            return; 
        }

        if (this.gameState === GameState.DEAL_SELECT_THEIR) {
            if (cell.ownerIndex !== undefined && cell.ownerIndex !== null && cell.ownerIndex !== this.currentPlayerIndex) {
                if ((cell.houses || 0) > 0) {
                    this.ui.addToLog("СИСТЕМА", "Не можна виміняти поле з будинками!");
                    return;
                }
                this.currentDeal.receiverIdx = cell.ownerIndex;
                this.currentDeal.requestedCellIdx = index;
                
                this.showDealModal(); 
            } else {
                this.ui.addToLog("СИСТЕМА", "Поле не можна отримати!");
                resetSelectionMode();
            }
            return;
        }
        
        if (this.gameState === GameState.SELECTING_FOR_BUY) {
            const check = HouseManager.canBuild(this.currentPlayerIndex, cell, Object.values(boardCells));
            
            if (check.success) {
                const price = HousePricingContext.getPrice(index);
                
                if (player.balance >= price) {
                    this.changePlayerBalance(this.currentPlayerIndex, -price);
        
                    cell.houses = (cell.houses || 0) + 1;
                    this.ui.drawHouse(index, cell.houses);
                    this.ui.addToLog(player.name, `Побудував будинок на ${cell.name}`);
                } else {
                    this.ui.addToLog(player.name, `Недостатньо коштів для будівництва`);
                }
            } else {
                this.ui.addToLog("СИСТЕМА", `${check.msg}`);
            }
            resetSelectionMode();
        }
    
        else if (this.gameState === GameState.SELECTING_FOR_SELL) {
            const check = HouseManager.canSell(this.currentPlayerIndex, cell, Object.values(boardCells));
            
            if (check.success) {
                const refund = HousePricingContext.getPrice(index) * 0.5;
                cell.houses -= 1;
                this.ui.drawHouse(index, cell.houses);
                this.changePlayerBalance(this.currentPlayerIndex, refund);
                this.ui.addToLog(player.name, `Продано дім на ${cell.name} за ${refund} грн`);
            } else {
                this.ui.addToLog("СИСТЕМА", `${check.msg}`);
            }
            resetSelectionMode();
        }

        else if (this.gameState === GameState.SELECTING_FOR_SELL_PROPERTY) {
            const validTypes = ['property', 'railway', 'business'];
        
        if (!validTypes.includes(cell.type)) {
            this.ui.addToLog("СИСТЕМА", "Це поле не можна продати!");
            resetSelectionMode();
            return;
        }

        if (cell.ownerIndex === this.currentPlayerIndex) {
            if (cell.type === 'property' && (cell.houses || 0) > 0) {
                this.ui.addToLog("СИСТЕМА", "Спочатку продайте всі будинки на цій ділянці");
            } else {
                const refund = cell.price * 0.5;
        
                cell.ownerIndex = undefined; 
                this.ui.removeOwnerMarker(index); 
        
                this.changePlayerBalance(this.currentPlayerIndex, refund);
        
                this.ui.addToLog(player.name, `Продав ділянку ${cell.name} за ${refund} грн`);
            }
        } else {
            this.ui.addToLog("СИСТЕМА", "Поле вам не належить!");
        }
        resetSelectionMode();
    }
}

private ableBuyingWindow(cellIndex: number, buyerIndex: number) {
    const cell = boardCells[cellIndex]; 
    const player = this.players[buyerIndex];

    if (!cell || !player) return;

    this.ui.setBuyingWindowActive(true);

    const container = document.querySelector('.container-2');
    const agreeBtn = container?.querySelector('.agree') as HTMLButtonElement;
    const disagreeBtn = container?.querySelector('.disagree') as HTMLButtonElement;

    if (!agreeBtn || !disagreeBtn) return;

    // Скидаємо старі кліки, щоб не було дублювання операцій
    agreeBtn.onclick = null;
    disagreeBtn.onclick = null;

    agreeBtn.onclick = (e) => {
        e.preventDefault();
        
        if (player.balance >= cell.price) {
            // Виклик методу, який ми щойно виправили
            this.changePlayerBalance(buyerIndex, -cell.price);
            
            // Пряме присвоєння в масив boardCells гарантує збереження даних
            boardCells[cellIndex]!.ownerIndex = buyerIndex; 
            
            if (!player.properties) player.properties = [];
            player.properties.push(boardCells[cellIndex]);

            this.ui.createOwnerMarker(
                cellIndex, 
                buyerIndex, 
                player.color, 
                this.getGridPosition(cellIndex)
            );

            this.ui.addToLog(player.name, `купив ${cell.name}`);
            
            // Обов'язково викликаємо закриття вікна
            this.finishBuying();
        } else {
            this.ui.addToLog(player.name, `недостатньо коштів!`);
        }
    };

    disagreeBtn.onclick = () => {
        this.finishBuying();
    };
}
    private finishBuying() {
        this.ui.setBuyingWindowActive(false);
        this.gameState = GameState.DECISION;
        this.updateControlButtons();
    }
    private endTurn(): void{
        const player = this.players[this.currentPlayerIndex];
        if (!player) return;
    
        // 1. Обробка дубля (той самий гравець кидає ще раз)
        if (this.lastRollWasDouble) {
            this.ui.addToLog(player.name, "Дубль! Кидайте ще раз");
            this.gameState = GameState.WAITING_FOR_ROLL;
            this.lastRollWasDouble = false;
        } 
        // 2. Передача ходу наступному
        else {
            this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
            const nextPlayer = this.players[this.currentPlayerIndex];
    
            // Пропускаємо тих, хто вже вибув (банкрутів)
            if (nextPlayer!.isBankrupt) {
                return this.endTurn(); 
            }
    
            // Перевірка фінансового стану наступного гравця
            if (nextPlayer!.balance < 0) {
                this.gameState = GameState.BANKRUPTCY;
                this.ui.addToLog("СИСТЕМА", `Черга ${nextPlayer!.name}, але ви в боргу! Продайте щось.`);
            } else {
                this.gameState = GameState.WAITING_FOR_ROLL;
            }
        }
    
        // Керування доступністю кубиків
        const canRoll = this.gameState === GameState.WAITING_FOR_ROLL;
        this.dice.setEnabled(canRoll);
        
        this.updateControlButtons();
    }
    private handleCommunityChest() {
        const card = communityCards[Math.floor(Math.random() * communityCards.length)];
        const player = this.players[this.currentPlayerIndex];
        if (!player || !card) return;
    
        this.ui.showCard("Общинна скарбниця", card.description, "#007bd8");
    
        this.changePlayerBalance(this.currentPlayerIndex, card.amount);
    
        const chanceButton = document.getElementById('chance-button');
        if (chanceButton) {
            chanceButton.onclick = () => {
                document.getElementById('card-display')!.style.display = 'none'; 
                
                if (player.balance >= 0) {
                    this.gameState = GameState.DECISION;
                } else {
                    this.gameState = GameState.BANKRUPTCY;
                }
                
                this.updateControlButtons();
            };
        }
    }

    private handleChance() {
        const card = chanceCards[Math.floor(Math.random() * chanceCards.length)];
        const player = this.players[this.currentPlayerIndex];
        if(!player){return;}
        this.ui.showCard("Шанс", card!.description, "#e9162d");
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
            this.ui.addToLog(player.name, `Штраф 50 грн за вихід з в'язниці.`);
        
            this.changePlayerBalance(this.currentPlayerIndex, -50);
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
                this.changePlayerBalance(this.currentPlayerIndex, -50);
                this.ui.addToLog(player.name, `заплатив 50 грн і виходить на наступному ходу`);
                this.releasePlayer(player);
                this.endTurn(); 
            } else {
                this.ui.addToLog(player.name, `недостатньо коштів для викупу!`);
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

    private showDealModal() {
        const modal = document.getElementById('deal-window');
        const textElem = document.getElementById('deal-text');
        if (!modal || !textElem) return;
    
        const sender = this.players[this.currentDeal.senderIdx];
        const receiver = this.players[this.currentDeal.receiverIdx!];
        const myCell = boardCells[this.currentDeal.offeredCellIdx!];
        const theirCell = boardCells[this.currentDeal.requestedCellIdx!];

        if (!sender || !theirCell || !myCell || !receiver) return;
    
        textElem.innerHTML = `
            <strong>${sender.name}</strong> пропонує обмін:<br>
            Ви віддаєте: <span style="color:red">${theirCell.name}</span><br>
            Ви отримуєте: <span style="color:green">${myCell.name}</span>
        `;
    
        modal.style.display = 'flex';
    
        const confirmBtn = document.getElementById('confirm-deal-btn');
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                const command = new ExchangeCommand(
                    this.ui,
                    this.players,
                    boardCells,
                    {
                        senderIdx: this.currentDeal.senderIdx,
                        receiverIdx: this.currentDeal.receiverIdx!,
                        offeredCellIdx: this.currentDeal.offeredCellIdx!,
                        requestedCellIdx: this.currentDeal.requestedCellIdx!
                    },
                    this.getGridPosition.bind(this)
                );
    
                command.execute(); 
    
                modal.style.display = 'none'; 
                this.resetAfterDeal(); 
            };
        }
    
        const cancelBtn = document.getElementById('cancel-deal-btn');
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                this.ui.addToLog("УГОДА", `${receiver.name} відмовився від обміну.`);
                modal.style.display = 'none';
                this.resetAfterDeal();
            };
        }
    }

    private resetAfterDeal() {
        document.querySelector('.game-board')?.classList.remove('selecting-mode');
        this.gameState = GameState.DECISION;
        this.updateControlButtons();
    }
}

(window as any).game = new MonopolyGame();