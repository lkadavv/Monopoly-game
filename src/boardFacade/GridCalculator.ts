export class GridCalculator {
    private readonly size = 11;

    public getGridPosition(cellIndex: number): { col: number, row: number } {
        if (cellIndex < 10) return { col: this.size - cellIndex, row: this.size };
        if (cellIndex < 20) return { col: 1, row: this.size - (cellIndex - 10) };
        if (cellIndex < 30) return { col: 1 + (cellIndex - 20), row: 1 };
        return { col: this.size, row: 1 + (cellIndex - 30) };
    }
}