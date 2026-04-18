import { boardCells } from '../cellsData.js';

export class CellDataService {
    public getCell(index: number) {
        return boardCells[index];
    }

    public getCityGroup(city: string) {
        if (!city) return [];
        return Object.values(boardCells).filter((c: any) => c.city === city);
    }

    public getAllCells() {
        return Object.values(boardCells);
    }

    public getBoardSize(): number {
        return Object.keys(boardCells).length;
    }
}