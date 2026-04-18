import { UIManager } from './UIManager.js';
import { MonopolyGame, GameState } from './MonopolyGame.js';
import { DiceManager } from './DiceManager.js';
import { Player } from './player.js';

export class JailManager {

    readonly jailFee = 50;

    constructor(
        private game: MonopolyGame,  
        private ui: UIManager,
        private dice: DiceManager,
    ) {}

    private releasePlayer(player: Player) {
        player.inJail = false; 
        player.jailAttempts = 0;
        this.ui.setJailWindowActive(false); 
        
        this.dice.setEnabled(true); 
    }
   
    private async handleJailRoll(total: number, isDouble: boolean) {
        const player = this.game.players[this.game.currentPlayerIndex];
        if (!player) return;
    
        if (isDouble) {
            this.ui.addToLog(player.name, `Дубль! Виходить на волю.`);
            this.releasePlayer(player); 
            
            this.ui.addToLog(player.name, "Кидай кубики для ходу!");
            return; 
        }
    
        player.jailAttempts++;
        if (player.jailAttempts >= 4) {
            this.ui.addToLog(player.name, `Штраф ${this.jailFee} грн за вихід з в'язниці.`);
        
            this.game.changePlayerBalance(this.game.currentPlayerIndex, -this.jailFee);
            this.releasePlayer(player);
            await this.game.moveManager.handlePlayerMove(total);
        } else {
            this.ui.addToLog(player.name, `Дубль не випав (спроба ${player.jailAttempts}/3)`);
            this.game.endTurn();
        }
    }

    public ableJailWindow(playerIndex: number) {
        const player = this.game.players[playerIndex];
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
                this.game.changePlayerBalance(this.game.currentPlayerIndex, -50);
                this.ui.addToLog(player.name, `заплатив ${this.jailFee} грн і виходить на наступному ходу`);
                this.releasePlayer(player);
                this.game.endTurn(); 
            } else {
                this.ui.addToLog(player.name, `недостатньо коштів для викупу!`);
            }
        }, { once: true });
        newDisagree.addEventListener('click', async () => {
            this.ui.setJailWindowActive(false);
            
            this.game.gameState = GameState.MOVING; 
            const result = await this.dice.roll();
            
            await this.handleJailRoll(result.total, result.isDouble);
        }, { once: true });
    }

}