import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { GameState } from './MonopolyGame.js';

export class BankruptcyManager {
    constructor(
        private game: any, 
        private ui: UIManager
    ) {}

    public tryRestoreStatus(playerIndex: number) {
        const player = this.game.players[playerIndex];
        if (!player) return;
    
        if (player.balance >= 0 && this.game.getGameState() === GameState.BANKRUPTCY) {
            player.bankruptcyTimer = 0; 
            this.game.setGameState(GameState.WAITING_FOR_ROLL);
            this.ui.addToLog("СИСТЕМА", `${player.name} погасив борги та повертається до гри!`);
        }
    }

    public checkFinancialCrisis(playerId: number, amount: number): boolean {
        const player = this.game.players[playerId];

        if (!player) {
            return false;
        }
        if (player.balance >= 0) {
            if (this.game.getGameState() === GameState.BANKRUPTCY) {
                this.game.setGameState(GameState.WAITING_FOR_ROLL);
                this.ui.addToLog("СИСТЕМА", `${player.name} виплатив борги!`);
            }
            return false; 
        }

        const hasAssetsToSell = this.game.boardService.getAllCells().some((cell: any) => 
            cell.ownerIndex === playerId && (cell.houses > 0 || !cell.isMortgaged)
        );

        if (hasAssetsToSell) {
            this.ui.addToLog("КРИЗА", `${player.name}, ви в мінусі! Продайте майно.`);
            this.game.setGameState(GameState.BANKRUPTCY);
            return true;
        } else {
            this.executeBankruptcy(playerId);
            return false;
        }
    }

   
    public executeBankruptcy(playerIndex: number) {
        const player = this.game.players[playerIndex];
        this.ui.addToLog("БАНКРУТ", `Гравець ${player.name} офіційно оголосив про банкрутство!`);

        this.game.boardService.getAllCells().forEach((cell: any) => {
            if (cell.ownerIndex === playerIndex) {
                cell.ownerIndex = null;
                cell.houses = 0;
                cell.isMortgaged = false;
                
                this.ui.removeOwnerMarker(cell.index);
                this.ui.drawHouse(cell.index, 0);
            }
        });

        player.isBankrupt = true;
        player.balance = 0;
        this.game.winManager.checkWinner(this.game.players);

        const token = document.getElementById(`token-${playerIndex}`);
        if (token) token.style.display = 'none';

        this.ui.updateUIBalances(this.game.players.map((p: any) => p.balance));
        
        this.game.nextTurn();
    }
}