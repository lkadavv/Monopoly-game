import { MonopolyGame } from './MonopolyGame.js';
import { BoardService } from './boardFacade/BoardService.js';
import { UIManager } from './UIManager.js';
import { DiceManager } from './DiceManager.js';
import { GameState } from './MonopolyGame.js';

export class MoveManager{

    constructor(
        private game: MonopolyGame, 
        private ui: UIManager, 
        private boardService: BoardService,
        private dice: DiceManager,
    ) {}

    
    public async executeNormalMove() {
        this.game.gameState = GameState.MOVING;
        this.game.updateControlButtons();
        this.dice.setEnabled(false);

        const result = await this.dice.roll();
        this.game.lastRollWasDouble = result.isDouble;
        const player = this.game.players[this.game.currentPlayerIndex];
        
        this.ui.addToLog(player!.name, `викинув ${result.total}`);
        await this.handlePlayerMove(result.total);
    }

    public async handlePlayerMove(steps: number) {
        const player = this.game.players[this.game.currentPlayerIndex];
        const boardSize = this.boardService.getBoardSize();
        if (!player) return;

        for (let i = 0; i < steps; i++) {
            player.position = (player.position + 1) % boardSize;
            if (player.position === 0) this.payingPerLap(this.game.currentPlayerIndex); 
            
            const coords = this.boardService.getPosition(player.position);
            this.ui.updateTokenPosition(this.game.currentPlayerIndex, coords);
            await new Promise(r => setTimeout(r, 400));
        }

        const finalPos = player.position;
        const cell = this.boardService.getCell(finalPos);

        if (cell && cell.type === 'chance') return this.game.cellAction.handleChance();
        if (cell && cell.type === 'community') return this.game.cellAction.handleCommunityChest();
        console.log(this.game.cellAction)

        this.game.cellAction.processCellAction(finalPos);

    }
    
        public payingPerLap(playerIndex: number) {
        const PayPerLap = 200;
                const player = this.game.players[playerIndex];
                if (!player) return;
        
        this.game.changePlayerBalance(playerIndex, PayPerLap);
                this.ui.updateUIBalances(this.game.players.map(p => p.balance));
                this.ui.addToLog(player.name, ` + 200 UAH за коло`);
        }
}