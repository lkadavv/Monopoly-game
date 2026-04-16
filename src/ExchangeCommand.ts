import type { ICommand } from './ICommand.js';
import { UIManager } from './UIManager.js';
import { Player } from './player.js';

export class ExchangeCommand implements ICommand {
    constructor(
        private ui: UIManager,
        private players: Player[],
        private boardCells: Record<number, any>,
        private data: {
            senderIdx: number;
            receiverIdx: number;
            offeredCellIdx: number;
            requestedCellIdx: number;
        },
        private getGridPos: (idx: number) => { col: number; row: number }
    ) {}

    execute(): void {
        const { senderIdx, receiverIdx, offeredCellIdx, requestedCellIdx } = this.data;
        const sender = this.players[senderIdx];
        const receiver = this.players[receiverIdx];

        // 1. Логічна зміна власника в масиві даних
        this.boardCells[offeredCellIdx].ownerIndex = receiverIdx;
        this.boardCells[requestedCellIdx].ownerIndex = senderIdx;

        // 2. Оновлення візуальної частини (UI)
        this.ui.removeOwnerMarker(offeredCellIdx);
        this.ui.removeOwnerMarker(requestedCellIdx);

        this.ui.createOwnerMarker(
            offeredCellIdx, 
            receiverIdx, 
            receiver!.color, 
            this.getGridPos(offeredCellIdx)
        );
        this.ui.createOwnerMarker(
            requestedCellIdx, 
            senderIdx, 
            sender!.color, 
            this.getGridPos(requestedCellIdx)
        );

        this.ui.addToLog("УГОДА", `Успішно: ${sender!.name} виміняв ${this.boardCells[requestedCellIdx].name} у ${receiver!.name}`);
    }
}