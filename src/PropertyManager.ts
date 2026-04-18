import { MonopolyGame } from './MonopolyGame.js';
import { BoardService } from './boardFacade/BoardService.js';
import { UIManager } from './UIManager.js';
import { GameState } from './MonopolyGame.js';
import { HouseManager } from './HouseManager.js';
import { HousePriceLogic} from './HousePriceLogic.js';

export class PropertyManager {

    public currentDeal: {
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

        constructor(
            private game: MonopolyGame, 
            private ui: UIManager, 
            private boardService: BoardService,
        ) {}
    
    public handleDealOwnSelection(index: number, cell: any, callback: () => void) {
        if (cell.ownerIndex === this.game.currentPlayerIndex) {
            if ((cell.houses || 0) > 0) {
                this.ui.addToLog("СИСТЕМА", "Поле з будинками не можна міняти!");
                return;
            }
            this.currentDeal.offeredCellIdx = index;
            this.game.gameState = GameState.DEAL_SELECT_THEIR; 
            this.ui.addToLog("СИСТЕМА", `Ви віддаєте ${cell.name}. Тепер оберіть поле іншого гравця.`);
        } else {
            this.ui.addToLog("СИСТЕМА", "Це не ваше поле!");
            callback();
        }
        return; 
    }

    public handleDealTheirSelection(index: number, cell: any, callback: () => void) {
        if (cell.ownerIndex !== undefined && cell.ownerIndex !== null && cell.ownerIndex !== this.game.currentPlayerIndex) {
            if ((cell.houses || 0) > 0) {
                this.ui.addToLog("СИСТЕМА", "Не можна виміняти поле з будинками!");
                return;
            }
            this.currentDeal.receiverIdx = cell.ownerIndex;
            this.currentDeal.requestedCellIdx = index;
            
            this.initiateDeal(); 
            callback();
        } else {
            this.ui.addToLog("СИСТЕМА", "Поле не можна отримати!");
            callback();
        }
        return;
    }

    
    public handleHouseBuying(index: number, cell: any, player: any, callback: () => void) {

        if (cell.type !== 'property') {
            this.ui.addToLog("СИСТЕМА", "Тут не можна будувати будинки!");
            callback();
            return;
        }

        const check = HouseManager.canBuild(this.game.currentPlayerIndex, cell, this.boardService);
            
            if (check.success) {
                const price = HousePriceLogic.getPrice(index);
                
                if (player.balance >= price) {
                    this.game.changePlayerBalance(this.game.currentPlayerIndex, -price);
        
                    cell.houses = (cell.houses || 0) + 1;
                    this.ui.drawHouse(index, cell.houses);
                    this.ui.addToLog(player.name, `Побудував будинок на ${cell.name}`);
                } else {
                    this.ui.addToLog(player.name, `Недостатньо коштів для будівництва`);
                }
            } else {
                this.ui.addToLog("СИСТЕМА", `${check.msg}`);
            }
            callback();
    }
    
    public handleHouseSelling(index: number, cell: any, player: any, callback: () => void) {
        const check = HouseManager.canSell(this.game.currentPlayerIndex, cell, this.boardService);
            
        if (check.success) {
            const refund = HousePriceLogic.getPrice(index) * 0.5;
            cell.houses -= 1;
            this.ui.drawHouse(index, cell.houses);
            this.game.changePlayerBalance(this.game.currentPlayerIndex, refund);
            this.ui.addToLog(player.name, `Продано дім на ${cell.name} за ${refund} грн`);
        } else {
            this.ui.addToLog("СИСТЕМА", `${check.msg}`);
        }
        callback();
    }
        
    public handlePropertySelling(index: number, cell: any, player: any, callback: () => void) {
        const validTypes = ['property', 'railway', 'business'];
        
        if (!validTypes.includes(cell.type)) {
            this.ui.addToLog("СИСТЕМА", "Не можна продати!");
            callback();
            return;
        }

        if (cell.ownerIndex === this.game.currentPlayerIndex) {
            if (cell.type === 'property' && (cell.houses || 0) > 0) {
                this.ui.addToLog("СИСТЕМА", "Продайте всі будинки на полі");
                callback(); 
                return;
            } else {
                const refund = cell.price * 0.5;
        
                cell.ownerIndex = undefined; 
                this.ui.removeOwnerMarker(index); 
        
                this.game.changePlayerBalance(this.game.currentPlayerIndex, refund);
        
                this.ui.addToLog(player.name, `Продав ділянку ${cell.name} за ${refund} грн`);
            }
        } else {
            this.ui.addToLog("СИСТЕМА", "Поле вам не належить!");
        }
        callback();
    }

    private executePurchase(cellIndex: number, buyerIndex: number) {
        const cell = this.boardService.getCell(cellIndex);
        const player = this.game.players[buyerIndex];
        if(!player) return;
    
        if (!cell || player.balance < cell.price) {
            this.ui.addToLog(player.name, "Недостатньо коштів!");
            return false;
        }
    
        this.game.changePlayerBalance(buyerIndex, -cell.price);
        
        cell.ownerIndex = buyerIndex;
        if (!player.properties) player.properties = [];
        player.properties.push(cell);
    
        this.ui.createOwnerMarker(
            cellIndex, 
            buyerIndex, 
            player.color, 
            this.boardService.getPosition(cellIndex)
        );
    
        this.ui.addToLog(player.name, `Купив ${cell.name}`);
        return true;
    }

    public ableBuyingWindow(cellIndex: number, buyerIndex: number) {
        const cell = this.boardService.getCell(cellIndex);
        if (!cell) return;
    
        this.ui.setBuyingWindowActive(true);
    
        const container = document.querySelector('.container-2');
        const agreeBtn = container?.querySelector('.agree') as HTMLButtonElement;
        const disagreeBtn = container?.querySelector('.disagree') as HTMLButtonElement;
    
        if (!agreeBtn || !disagreeBtn) return;

        agreeBtn.onclick = (e) => {
            e.preventDefault();
            const success = this.executePurchase(cellIndex, buyerIndex);
            if (success) {
                this.finishBuying();
            }
        };

        disagreeBtn.onclick = () => {
            this.finishBuying();
        };
    }
    
    private finishBuying() {
        this.ui.setBuyingWindowActive(false);
        this.game.gameState = GameState.DECISION;
        this.game.updateControlButtons();
    }

    public initiateDeal() {
        const sender = this.game.players[this.currentDeal.senderIdx!];
        const receiver = this.game.players[this.currentDeal.receiverIdx!];
        const myCell = this.boardService.getCell(this.currentDeal.offeredCellIdx!);
        const theirCell = this.boardService.getCell(this.currentDeal.requestedCellIdx!);

        if (!sender || !receiver || !myCell || !theirCell) return;

        if (typeof this.ui.showDealModal !== 'function') {
            console.error('showDealModal is not a function', this.ui);
            return;
        }

        this.ui.showDealModal(
            sender.name,
            receiver.name,
            myCell.name,
            theirCell.name,
            () => {
                // Confirm callback
                const offeredIdx = this.currentDeal.offeredCellIdx!;
                const requestedIdx = this.currentDeal.requestedCellIdx!;

                myCell.ownerIndex = receiver.id;
                theirCell.ownerIndex = sender.id;

                this.ui.removeOwnerMarker(offeredIdx);
                this.ui.createOwnerMarker(offeredIdx, receiver.id, receiver.color, this.boardService.getPosition(offeredIdx));

                this.ui.removeOwnerMarker(requestedIdx);
                this.ui.createOwnerMarker(requestedIdx, sender.id, sender.color, this.boardService.getPosition(requestedIdx));

                this.ui.addToLog("УГОДА", `${sender.name} та ${receiver.name} обмінялися майном.`);
                this.resetAfterDeal();
            },
            () => {
                // Cancel callback
                this.ui.addToLog("УГОДА", `${receiver.name} відмовився від обміну.`);
                this.resetAfterDeal();
            }
        );
    }

    private resetAfterDeal() {
        document.querySelector('.game-board')?.classList.remove('selecting-mode');
        this.game.gameState = GameState.DECISION;
        this.game.updateControlButtons();
    }

}
