import { Player } from './player.js';
import { UIManager } from './UIManager.js';
import { GameState } from './MonopolyGame.js';

export class BankruptcyManager {
    private readonly MAX_BANKRUPTCY_TURNS = 3;

    constructor(
        private game: any, 
        private ui: UIManager
    ) {}
        
    public processTurnInBankruptcy(playerIndex: number) {
        const player = this.game.players[playerIndex];

        player.bankruptcyTimer++;
        
        const remainingTurns = this.MAX_BANKRUPTCY_TURNS - player.bankruptcyTimer;

        if (player.bankruptcyTimer >= this.MAX_BANKRUPTCY_TURNS) {
            this.ui.addToLog("ЧАС ВИЙШОВ", `${player.name} не зміг знайти кошти за 3 ходи!`);
            this.executeBankruptcy(playerIndex);
        } else {
            this.ui.addToLog("ПОПЕРЕДЖЕННЯ", 
                `${player.name}, у вас залишилось ${remainingTurns} хід(оди), щоб вийти з мінуса!`);
        }
    }


    public tryRestoreStatus(playerIndex: number) {
        const player = this.game.players[playerIndex];
        if (!player) return;
    
        // Якщо гравець був у стані банкрутства, але тепер має гроші
        if (player.balance >= 0 && this.game.getGameState() === GameState.BANKRUPTCY) {
            player.bankruptcyTimer = 0; // Скидаємо лічильник "3 кола"
            this.game.setGameState(GameState.WAITING_FOR_ROLL);
            this.ui.addToLog("СИСТЕМА", `${player.name} погасив борги та повертається до гри!`);
        }
    }

    public checkFinancialCrisis(playerIndex: number, amount: number): boolean {
        const player = this.game.players[playerIndex];
        if (player.balance >= 0) {
            if (this.game.getGameState() === GameState.BANKRUPTCY) {
                this.game.setGameState(GameState.WAITING_FOR_ROLL);
                this.ui.addToLog("СИСТЕМА", `${player.name} виплатив борги!`);
            }
            return false; 
        }

        // Якщо баланс від'ємний — шукаємо майно
        const hasAssetsToSell = this.game.boardCells.some((cell: any) => 
            cell.ownerIndex === playerIndex && (cell.houses > 0 || !cell.isMortgaged)
        );

        if (hasAssetsToSell) {
            this.ui.addToLog("КРИЗА", `${player.name}, ви в мінусі! Продайте майно.`);
            this.game.setGameState(GameState.BANKRUPTCY);
            return true;
        } else {
            // Миттєвий фінал, якщо нічого продавати
            this.executeBankruptcy(playerIndex);
            return false;
        }
    }

    /**
     * Процедура повного банкрутства та очищення дошки
     */
    public executeBankruptcy(playerIndex: number) {
        const player = this.game.players[playerIndex];
        this.ui.addToLog("БАНКРУТ", `Гравець ${player.name} офіційно оголосив про банкрутство!`);

        // 1. Очищення клітинок
        this.game.boardCells.forEach((cell: any) => {
            if (cell.ownerIndex === playerIndex) {
                cell.ownerIndex = null;
                cell.houses = 0;
                cell.isMortgaged = false;
                
                // Викликаємо методи UI для очищення
                this.ui.removeOwnerMarker(cell.index);
                this.ui.drawHouse(cell.index, 0); // Очистить візуал будинків/готелів
            }
        });

        // 2. Логічне видалення гравця
        player.isBankrupt = true;
        player.balance = 0;
        this.game.winManager.checkWinner(this.game.players);

        // 3. Візуальне видалення токена
        const token = document.getElementById(`token-${playerIndex}`);
        if (token) token.style.display = 'none';

        this.ui.updateUIBalances(this.game.players.map((p: any) => p.balance));
        
        // 4. Перехід до наступного гравця
        this.game.nextTurn();
    }
}