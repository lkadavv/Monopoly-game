import { boardCells } from './cellsData';

export class SaveManager {
    private readonly SAVE_KEY = 'monopoly_save_data';

    constructor(private game: any) {}

    public saveGame() {
        const cellsArray = Object.values(boardCells); 
    
        const gameState = {
            players: this.game.players,
            currentPlayerIndex: this.game.currentPlayerIndex,
            cellsData: cellsArray.map((cell: any) => ({
                ownerIndex: cell.ownerIndex,
                houses: cell.houses,
                isMortgaged: cell.isMortgaged
            }))
        };
    
        localStorage.setItem('monopoly_save_data', JSON.stringify(gameState));
        this.game.ui.addToLog("СИСТЕМА", "Гру збережено успішно!");
    }

    public loadGame(): boolean {
        const savedData = localStorage.getItem(this.SAVE_KEY);
        if (!savedData) return false;

        const data = JSON.parse(savedData);

        this.game.players = data.players;
        this.game.currentPlayerIndex = data.currentPlayerIndex;

        data.cellsData.forEach((cellData: any, index: number) => {
            if (this.game.boardCells[index]) {
                this.game.boardCells[index].ownerIndex = cellData.ownerIndex;
                this.game.boardCells[index].houses = cellData.houses;
                this.game.boardCells[index].isMortgaged = cellData.isMortgaged;
            }
        });
        this.refreshUI();
        this.game.ui.addToLog("СИСТЕМА", "Гру завантажено з останнього збереження.");
        this.game.ui.updateUIBalances(this.game.players.map((p: any) => p.balance));
        this.game.players.forEach((p: any, i: number) => {
            const coords = this.game.getGridPosition(p.position);
            this.game.ui.updateTokenPosition(i, coords);
        });

        return true;
    }

    private refreshUI() {
        this.game.ui.updateUIBalances(this.game.players.map((p: any) => p.balance));
        
        this.game.players.forEach((p: any, i: number) => {
            const coords = this.game.getGridPosition(p.position);
            this.game.ui.updateTokenPosition(i, coords);
        });
    
        Object.entries(boardCells).forEach(([id, cell]: [string, any]) => {
            const cellIndex = parseInt(id);
    
            if (cell.ownerIndex !== undefined && cell.ownerIndex !== null) {
                const owner = this.game.players[cell.ownerIndex];
                const pos = this.game.getGridPosition(cellIndex);
                
                this.game.ui.createOwnerMarker(cellIndex, cell.ownerIndex, owner.color, pos);
    
                if (cell.houses > 0) {
                    this.game.ui.drawHouse(cellIndex, cell.houses);
                }
            }
        });
    }
}