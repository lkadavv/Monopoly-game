import type { ICommand } from './ICommand.js';
import { UIManager } from './UIManager.js';
import { Player } from './player.js';
import { BoardService } from './boardFacade/BoardService.js';

export class ExchangeCommand implements ICommand {
    constructor(
        private ui: UIManager,
        private players: Player[],
        private boardService: BoardService,
        private data: {
            senderIdx: number;
            receiverIdx: number;
            offeredCellIdx: number;
            requestedCellIdx: number;
        },
    ) {}

    execute(): void {
        const { senderIdx, receiverIdx, offeredCellIdx, requestedCellIdx } = this.data;
        const sender = this.players[senderIdx];
        const receiver = this.players[receiverIdx];

       const offeredCell = this.boardService.getCell(offeredCellIdx);
       const requestedCell = this.boardService.getCell(requestedCellIdx);

        if (!offeredCell || ! requestedCell) return;

        offeredCell.ownerIndex = receiverIdx;
        requestedCell.ownerIndex = senderIdx;

        this.ui.removeOwnerMarker(offeredCellIdx);
        this.ui.removeOwnerMarker(requestedCellIdx);

        this.ui.createOwnerMarker(
            offeredCellIdx, 
            receiverIdx, 
            receiver!.color, 
            this.boardService.getPosition(offeredCellIdx)
        );
        this.ui.createOwnerMarker(
            requestedCellIdx, 
            senderIdx, 
            sender!.color, 
            this.boardService.getPosition(requestedCellIdx)
        );

        this.ui.addToLog("УГОДА", `Успішно: ${sender!.name} виміняв $${requestedCell.name} у ${receiver!.name}`);
    }
}