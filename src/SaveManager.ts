import { boardCells } from './cellsData';

export class SaveManager {
    private readonly SAVE_KEY = 'monopoly_save_data';

    constructor(private game: any) {}
    public saveGame() {
        const dataToSave = {
            currentPlayerIndex: this.game.currentPlayerIndex,
            players: this.game.players.map((p: any) => ({
                name: p.name,
                balance: p.balance,
                position: p.position,
                color: p.color,
                isBankrupt: p.isBankrupt
            })),
            cellsData: this.game.boardService.getAllCells().map((cell: any) => ({
                ownerIndex: cell.ownerIndex,
                houses: cell.houses,
                isMortgaged: cell.isMortgaged
            }))
        };
    
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(dataToSave));
        this.game.ui.addToLog("СИСТЕМА", "Прогрес збережено!");
    }


    public loadGame(): boolean {
        const savedData = localStorage.getItem(this.SAVE_KEY);
        if (!savedData) return false;
    
        const data = JSON.parse(savedData);
    
        this.game.players = data.players.map((savedPlayer: any) => {
            return {
                ...savedPlayer,
                balance: savedPlayer.balance || 0, 
                position: savedPlayer.position || 0
            };
        });
    
        this.game.currentPlayerIndex = data.currentPlayerIndex || 0;
    
        data.cellsData.forEach((cellData: any, index: number) => {
            if (this.game.boardCells[index]) {
                this.game.boardCells[index].ownerIndex = cellData.ownerIndex;
                this.game.boardCells[index].houses = cellData.houses;
            }
        });
    
        this.refreshUI();
        const balances = this.game.players.map((p: any) => p.balance);
        this.game.ui.updateUIBalances(balances);
        this.game.currentPlayerIndex = data.currentPlayerIndex;
        this.game.endTurn();
        this.game.ui.addToLog("СИСТЕМА", `Гру завантажено. Ходить: ${this.game.players[this.game.currentPlayerIndex].name}`);
        return true;
    }

    private refreshUI() {
        this.game.ui.updateUIBalances(this.game.players.map((p: any) => p.balance));
        
        this.game.players.forEach((p: any, i: number) => {
           const currentPos = parseInt(p.position) || 0; 
        const coords = this.game.boardService.getPosition(currentPos);
        
        console.log(`Player ${i} moving to ${currentPos}`, coords); // Перевір це в консолі F12
        this.game.ui.updateTokenPosition(i, coords);
        });
    
        Object.entries(boardCells).forEach(([id, cell]: [string, any]) => {
            const cellIndex = parseInt(id);
    
            if (cell.ownerIndex !== undefined && cell.ownerIndex !== null) {
                const owner = this.game.players[cell.ownerIndex];
                const pos = this.game.boardService.getPosition(cellIndex);
                
                this.game.ui.createOwnerMarker(cellIndex, cell.ownerIndex, owner.color, pos);
    
                if (cell.houses > 0) {
                    this.game.ui.drawHouse(cellIndex, cell.houses);
                }
            }
        });
    }
}