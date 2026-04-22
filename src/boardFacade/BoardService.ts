import { GridCalculator } from './GridCalculator';
import { CellDataService } from './CellDataService';

export class BoardService {
    public static readonly JAIL_POSITION = 10;
    public static readonly START_POSITION = 0;
    private grid = new GridCalculator();
    private data = new CellDataService();

    public getPosition(index: number) {
        return this.grid.getGridPosition(index);
    }

    public getCell(index: number) {
        return this.data.getCell(index);
    }

    public getAllCells() {
        return this.data.getAllCells();
    }

    public getBoardSize(): number {
        return this.data.getBoardSize();
    } 

    public checkFullMonopoly(cellIndex: number, ownerIndex: number): boolean {
        const currentCell = this.data.getCell(cellIndex);
        if (!currentCell || !currentCell.city) return false;
    
        return this.ownsFullCity(currentCell.city, ownerIndex);
    }

    public getCityGroup(city: string) {
        return this.data.getCityGroup(city);
    }

    public ownsFullCity(city: string, playerIndex: number): boolean {
        const group = this.getCityGroup(city);
        return group.length > 0 && group.every(c => c.ownerIndex === playerIndex);
    }
}