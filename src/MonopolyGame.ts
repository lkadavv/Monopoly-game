import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { boardCells } from './cellsData.js';
import { DiceManager } from './DiceManager.js';
import { Rent } from './Rent.js';
import { ExchangeCommand } from './ExchangeCommand';
import { BankruptcyManager } from './BankruptcyManager.js';
import { WinManager } from './WinManager.js';
import { SaveManager } from './SaveManager.js';
import { MoveManager } from './MoveManager.js';
import { BoardService } from './boardFacade/BoardService';
import { CellActionManager } from './CellActionManager.js';
import { JailManager } from './JailManager.js';
import { PropertyManager } from './PropertyManager.js';
import { SoundProxy } from './SoundProxy.js';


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
    public players: Player[] = [];
    public rentManager: Rent;
    private winManager: WinManager;
    private saveManager: SaveManager;
    public cellAction: CellActionManager;
    public moveManager: MoveManager;
    public boardCells: any = boardCells;
    public gameState: GameState = GameState.WAITING_FOR_ROLL;
    public currentPlayerIndex = 0;
    private boardService: BoardService;
    private ui: UIManager;
    private dice = new DiceManager();
    private colors = ['#007bd8', '#ffdb28', '#e9162d', '#f28200', '#1fb819', '#00e1da', '#8f2be7', '#fb4fd9'];
    public lastRollWasDouble = false;
    private bankruptcyManager: BankruptcyManager;
    public jailManager: JailManager;
    public property: PropertyManager;
   
    constructor() {

        this.boardService = new BoardService();
        this.ui = new UIManager(this.boardService);
        this.dice = new DiceManager();
        
        this.winManager = new WinManager(this, this.ui);
        this.saveManager = new SaveManager(this);
        this.bankruptcyManager = new BankruptcyManager(this, this.ui);
        this.property = new PropertyManager(this, this.ui, this.boardService);
        this.rentManager = new Rent(this.players, this.ui, this);
        this.cellAction = new CellActionManager(this, this.ui, this.boardService, this.property);
        this.moveManager = new MoveManager(this, this.ui, this.boardService, this.dice);
        this.jailManager = new JailManager(this, this.ui, this.dice);
        
        this.setupEventListeners();
        this.setupHouseControls(); 
        this.init();

    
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
        this.bankruptcyManager.tryRestoreStatus(this.currentPlayerIndex);

        if (player.balance < 0) {
            this.bankruptcyManager.checkFinancialCrisis(playerIndex);
        } else {
            if (this.gameState === GameState.BANKRUPTCY) {
                this.gameState = GameState.WAITING_FOR_ROLL;
            }
        }
    }

    private init() {
        const rawData = localStorage.getItem('monopolyPlayers');
        const names: string[] = rawData ? JSON.parse(rawData) : [];
        const soundBtn = document.getElementById('toggle-sound-btn');
        if (soundBtn) {
            soundBtn.onclick = () => {
                const muted = SoundProxy.getInstance().toggleMute(); 
                
                soundBtn.textContent = muted ? '🔈' : '🔊';
            };
        }
        
        if (names.length === 0) {
            window.location.href = 'index.html';
            return;
        }
        this.players = names.map((name, i) => {
            const player = new Player(i, name, this.colors[i] ?? '#ccc', 0, false);
            player.attach(this.ui);
            return player;
        });
        this.ui.setBuyingWindowActive(false); 
        this.ui.setJailWindowActive(false); 
        this.ui.renderPlayerCards(this.players);
        
        const startCoords = this.boardService.getPosition(0);
        this.ui.createCellsUI();
        this.ui.createTokensUI(this.players, startCoords); 
        
        this.updateControlButtons();
    }

    private setupEventListeners() {
        const rollBtn = document.querySelector('.roll');
        rollBtn?.addEventListener('click', async () => {
            if (this.gameState !== GameState.WAITING_FOR_ROLL) return;
        
            const player = this.players[this.currentPlayerIndex];
            if (!player) return;
        
            if (player.inJail) {
                this.jailManager.ableJailWindow(this.currentPlayerIndex);
                return; 
            }
            this.moveManager.executeNormalMove();
        });
        const board = document.querySelector('.game-board');
        board?.addEventListener('click', (event) => {
            const cellEl = (event.target as HTMLElement).closest('.cell');
            
            if (cellEl) {
                const index = parseInt(cellEl.getAttribute('data-index') || "0");
                console.log("Клікнуто по клітинці через делегування:", index);
                this.cellAction.onCellClick(index);
            }
        });
    }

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
                    
                    this.ui.addToLog("СИСТЕМА", "Оберіть своє поле для обміну");
                    
                    this.property.currentDeal = { 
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
                this.ui.addToLog("СИСТЕМА", "Оберіть клітинку для купівлі");
                this.updateControlButtons();
            }
        });
    
        sellBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION|| this.gameState === GameState.BANKRUPTCY) {
                this.gameState = GameState.SELECTING_FOR_SELL;
                boardElement?.classList.add('selecting-mode');
                this.ui.addToLog("СИСТЕМА", "Оберіть поле для продажу будинку");
                this.updateControlButtons();
            }
        });

        sellPropertyBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION|| this.gameState === GameState.BANKRUPTCY) {
                this.gameState = GameState.SELECTING_FOR_SELL_PROPERTY;
                boardElement?.classList.add('selecting-mode');
                this.ui.addToLog("СИСТЕМА", "Оберіть поле для проджу");
                this.updateControlButtons();
            }
        });

        endBtn?.addEventListener('click', () => {
            if (this.gameState === GameState.DECISION) {
                this.endTurn();
            }
        });
    }

    public updateControlButtons() {
        const rollBtn = document.querySelector('.roll') as HTMLButtonElement;
        const buyBtn = document.getElementById('buyHouseBtn') as HTMLButtonElement;
        const sellBtn = document.getElementById('sellHouseBtn') as HTMLButtonElement;
        const sellPropertyBtn = document.getElementById('sellPropertyBtn') as HTMLButtonElement;
        const endBtn = document.getElementById('endTurnBtn') as HTMLButtonElement;
        const dealBtn = document.getElementById('dealBtn') as HTMLButtonElement;

        const player = this.players[this.currentPlayerIndex];
        if (!player) return;
    
        const isBankruptcy = this.gameState === GameState.BANKRUPTCY;
        const isDecision = this.gameState === GameState.DECISION;
        const canSell = isDecision || isBankruptcy;

        if (rollBtn) rollBtn.disabled = this.gameState !== GameState.WAITING_FOR_ROLL;
        if (buyBtn) buyBtn.disabled = this.gameState !== GameState.DECISION;
        if (sellBtn) sellBtn.disabled = !canSell;
        if (sellPropertyBtn) sellPropertyBtn.disabled = !canSell;
        if (dealBtn) dealBtn.disabled = this.gameState !== GameState.DECISION;
        if (endBtn) {
            endBtn.disabled = (this.gameState !== GameState.DECISION && !isBankruptcy) || player.balance < 0;
        }

        buyBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_BUY);
        sellBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_SELL);
        sellPropertyBtn?.classList.toggle('active-mode', this.gameState === GameState.SELECTING_FOR_SELL_PROPERTY);
        dealBtn?.classList.toggle('active-mode', this.gameState === GameState.DEAL_SELECT_OWN || this.gameState === GameState.DEAL_SELECT_THEIR);
    }

    public endTurn(): void{
        const player = this.players[this.currentPlayerIndex];
        if (!player) return;
    
        if (this.lastRollWasDouble) {
            this.ui.addToLog(player.name, "Дубль! Кидайте ще раз");
            this.gameState = GameState.WAITING_FOR_ROLL;
            this.lastRollWasDouble = false;
        } 
        else {
            this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
            const nextPlayer = this.players[this.currentPlayerIndex];
    
            if (nextPlayer!.isBankrupt) {
                return this.endTurn(); 
            }
    
            if (nextPlayer!.balance < 0) {
                this.gameState = GameState.BANKRUPTCY;
                this.ui.addToLog("СИСТЕМА", `Черга ${nextPlayer!.name}, але ви в боргу! Продайте щось.`);
                this.bankruptcyManager.checkFinancialCrisis(this.currentPlayerIndex);

            } else {
                this.gameState = GameState.WAITING_FOR_ROLL;
            }
        }
    
        const canRoll = this.gameState === GameState.WAITING_FOR_ROLL;
        this.dice.setEnabled(canRoll);
        
        this.updateControlButtons();
    }
}

(window as any).game = new MonopolyGame();