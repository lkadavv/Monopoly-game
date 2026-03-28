import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { boardCells } from './cellsData.js';
import { DiceManager } from './dice.js';
import { communityCards } from './luckCardsData.js';
import { chanceCards } from './luckCardsData.js';

export class MonopolyGame {
    private players: Player[] = [];
    private currentPlayerIndex = 0;
    private cellOwners: (number | null)[] = new Array(40).fill(null);
    private ui = new UIManager();
    private dice = new DiceManager();
    private colors = ['#007bd8', '#ffdb28', '#e9162d', '#f28200', '#1fb819', '#00e1da', '#8f2be7', '#fb4fd9'];
    private lastRollWasDouble = false;

    constructor() {
        this.init();
        this.setupEventListeners();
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
        this.ui.createTokensUI(this.players, startCoords); 
        
        this.ui.updateUIBalances(this.players.map(p => p.balance));
    }

    private setupEventListeners() {
        const rollBtn = document.querySelector('.roll');
        rollBtn?.addEventListener('click', async () => {
            const player = this.players[this.currentPlayerIndex];
            if (!player) return;
    
            if (player.inJail) {
                this.ableJailWindow(this.currentPlayerIndex);
                console.log(`${player.name} у в'язниці, відкриваємо вікно`);
                return; 
            }
            console.log(`${player.name} вільний, виконуємо хід`);
            this.executeNormalMove();
        });
    }
    
    private async executeNormalMove() {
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
            
            if (player.position === 0) {
                this.payingPerLap(this.currentPlayerIndex); 
            }
            const coords = this.getGridPosition(player.position);
        
            this.ui.updateTokenPosition(this.currentPlayerIndex, coords);
            await new Promise(r => setTimeout(r, 400));
        }

        const finalPos = player.position;
        const cell = boardCells[finalPos];

        if (cell && (cell.type === 'property' ||  cell.type === 'railway') && this.cellOwners[finalPos] === null) {
            this.ableBuyingWindow(finalPos, this.currentPlayerIndex);
            return;
        }

        if (cell && cell.type === 'chance'){
            this.handleChance();
            return;
        }

        if (cell && cell.type === 'community'){
            this.handleCommunityChest();
            return;
        }

        if (finalPos === 10) {
    const player = this.players[this.currentPlayerIndex]; 
    if (player) {
                player.inJail = true; 
            this.ableJailWindow(this.currentPlayerIndex);
    }
            return;
        }

        if (finalPos === 30) {
            const player = this.players[this.currentPlayerIndex]; // Беремо посилання на поточного гравця
            if (player) {
                player.inJail = true; // Змінюємо статус
                player.jailAttempts = 0;
                player.position = 10;
                this.ui.updateTokenPosition(this.currentPlayerIndex, this.getGridPosition(10));
                this.ui.addToLog(player.name, "відправляється у в'язницю!");
            }
            this.endTurn(); 
            return;
        }

        this.endTurn();
        
    }

    private payingPerLap(playerIndex: number) {
        const player = this.players[playerIndex];
        if (!player) return;

        player.balance += 200;
        this.ui.updateUIBalances(this.players.map(p => p.balance));
        this.ui.addToLog(player.name, ` + 200 UAH за коло`);
    }

    private ableBuyingWindow(cellIndex: number, buyerIndex: number) {
        const cell = boardCells[cellIndex];
        const player = this.players[buyerIndex];
        const container = document.querySelector('.container-2');
        
        if (!cell || (cell.type !== 'property' && cell.type !== 'railway') || !player || !container) return;
    
        this.ui.setBuyingWindowActive(true);
    
        let agreeBtn = container.querySelector('.agree') as HTMLButtonElement;
        let disagreeBtn = container.querySelector('.disagree') as HTMLButtonElement;
    
        const newAgree = agreeBtn.cloneNode(true) as HTMLButtonElement;
        const newDisagree = disagreeBtn.cloneNode(true) as HTMLButtonElement;
        
        agreeBtn.parentNode?.replaceChild(newAgree, agreeBtn);
        disagreeBtn.parentNode?.replaceChild(newDisagree, disagreeBtn);
    
        agreeBtn = newAgree;
        disagreeBtn = newDisagree;
    
        const handleAgree = () => {
            if (player.balance >= cell.price) {
                player.balance -= cell.price;
                this.cellOwners[cellIndex] = buyerIndex;
                
                this.ui.createOwnerMarker(cellIndex, buyerIndex, player.color, this.getGridPosition(cellIndex));
                this.ui.updateUIBalances(this.players.map(p => p.balance));
                this.ui.addToLog(player.name, `купив ${cell.name}`);
                
                this.finishBuying();
            } else {
                this.ui.addToLog(player.name, `недостатньо коштів`);
                this.finishBuying();
            }
        };
    
        const handleDisagree = () => {
            this.ui.addToLog(player.name, `відмовився від купівлі`);
            this.finishBuying();
        };
    
        agreeBtn.addEventListener('click', handleAgree, { once: true });
        disagreeBtn.addEventListener('click', handleDisagree, { once: true });
    }

    private finishBuying() {
        this.ui.setBuyingWindowActive(false);
        this.endTurn();
    }

    private endTurn() {
        const player = this.players[this.currentPlayerIndex];
         if (!player) return;

        if (this.lastRollWasDouble) {
            this.ui.addToLog(player.name, "Дубль! Кидайте ще раз");
            this.dice.setEnabled(true);
            this.lastRollWasDouble = false; 
            return; 
        }

        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        this.dice.setEnabled(true);
    }

    getGridPosition(cellIndex: number): { col: number, row: number } {
        const size = 11;
        if (cellIndex < 10) return { col: size - cellIndex, row: size };
        if (cellIndex < 20) return { col: 1, row: size - (cellIndex - 10) };
        if (cellIndex < 30) return { col: 1 + (cellIndex - 20), row: 1 };
        return { col: size, row: 1 + (cellIndex - 30) };
    }

    private handleCommunityChest() {
        const card = communityCards[Math.floor(Math.random() * communityCards.length)];
        const player = this.players[this.currentPlayerIndex];
        if (!player) return; 
        this.ui.showCard("ШАНС", card!.description, "#007bd8");
        player.balance += card!.amount;
        
        this.ui.addToLog(player.name, card!.amount.toString());
        this.ui.updateUIBalances(this.players.map(p => p.balance));

        const btn = document.getElementById('chance-button');
        if (btn) {
            btn.onclick = () => {
                document.getElementById('card-display')!.style.display = 'none'; 
                this.endTurn();
            };
        }
    }
    
    private handleChance() {
        const card = chanceCards[Math.floor(Math.random() * chanceCards.length)];
        const player = this.players[this.currentPlayerIndex];
        if (!player) return;

        this.ui.showCard("Общинна скарбниця", card!.description,  "#e9162d");
        player.position = card!.targetCellIndex;
        
        this.ui.addToLog(player.name, `Перемістився на поле ${boardCells[card!.targetCellIndex]?.name}`);
        
        const coords = this.getGridPosition(player.position);
        this.ui.updateTokenPosition(this.currentPlayerIndex, coords);

        const btn = document.getElementById('chance-button');
        if (btn) {
            btn.onclick = () => {
                document.getElementById('card-display')!.style.display = 'none'; 
                this.endTurn(); 
            };
        }
    }
private releasePlayer(player: Player) {
    player.inJail = false; // Знімаємо статус
    player.jailAttempts = 0; // Скидаємо спроби
    this.ui.setJailWindowActive(false); // Закриваємо вікно
    
    // ВАЖЛИВО: Після звільнення ми маємо дати гравцеві можливість кинути кубики
    this.dice.setEnabled(true); 
}

private async handleJailRoll(total: number, isDouble: boolean) {
    const player = this.players[this.currentPlayerIndex];
    if (!player) return;

    if (isDouble) {
        this.ui.addToLog(player.name, `ВИКИНУВ ДУБЛЬ! Виходить на волю.`);
        this.releasePlayer(player); // Змінюємо статус на FALSE
        
        this.ui.addToLog(player.name, "Кидай кубики для ходу!");
        // Ми НЕ викликаємо endTurn. Гравець просто натискає Roll ще раз.
        return; 
    }

    player.jailAttempts++;
    if (player.jailAttempts >= 4) {
        this.ui.addToLog(player.name, `Штраф 50 грн та вихід.`);
        player.balance -= 50;
        this.ui.updateUIBalances(this.players.map(p => p.balance));
        this.releasePlayer(player);
        
        // Оскільки це був примусовий вихід, він ходить на те, що вже викинув
        await this.handlePlayerMove(total);
    } else {
        this.ui.addToLog(player.name, `Дубль не випав (спроба ${player.jailAttempts}/3)`);
        this.endTurn(); // Хід переходить до наступного
    }
}
private ableJailWindow(playerIndex: number) {
    const player = this.players[playerIndex];
    const container = document.querySelector('.container-jail');
    if (!player || !container) return;

    this.ui.setJailWindowActive(true);
    this.dice.setEnabled(false); 

    const oldAgree = container.querySelector('.agree') as HTMLButtonElement;
    const oldDisagree = container.querySelector('.disagree') as HTMLButtonElement;
    const newAgree = oldAgree.cloneNode(true) as HTMLButtonElement;
    const newDisagree = oldDisagree.cloneNode(true) as HTMLButtonElement;
    oldAgree.parentNode?.replaceChild(newAgree, oldAgree);
    oldDisagree.parentNode?.replaceChild(newDisagree, oldDisagree);

    // ВАРІАНТ "ТАК": Платить 50 і СТОЇТЬ (чекає наступного кола)
    newAgree.addEventListener('click', () => {
        if (player.balance >= 50) {
            player.balance -= 50;
            this.ui.updateUIBalances(this.players.map(p => p.balance));
            this.ui.addToLog(player.name, `заплатив за вихід (чекає наступного ходу)`);
            
            this.releasePlayer(player);
            this.lastRollWasDouble = false; // На всякий випадок скидаємо
            this.endTurn(); // Хід переходить до наступного
        } else {
            this.ui.addToLog(player.name, `недостатньо коштів!`);
        }
    }, { once: true });

    newDisagree.addEventListener('click', async () => {
        this.ui.setJailWindowActive(false);
        
        const result = await this.dice.roll();
        // ТУТ МАЄ БУТИ ТІЛЬКИ ЦЕЙ ВИКЛИК:
        await this.handleJailRoll(result.total, result.isDouble);
    }, { once: true });
}
    
}

(window as any).game = new MonopolyGame();