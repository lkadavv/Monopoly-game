import { HousePriceLogic } from './HousePriceLogic';
import { BoardService } from './boardFacade/BoardService'

export class HouseManager {
    static canBuild(playerIndex: number, targetCell: any, boardService: BoardService): { success: boolean; msg?: string } {

        if (!boardService.ownsFullCity(targetCell.city, playerIndex)) {
            return { success: false, msg: "Зберіть усі картки міста!" };
        }

        const groupCells = boardService.getCityGroup(targetCell.city)
        const currentHouses = targetCell.houses || 0;
        if (currentHouses >= 5) return { success: false, msg: "Тут уже максимум будинків!" };
    
        const minHousesInGroup = Math.min(...groupCells.map(c => c.houses || 0));
    
        if (currentHouses > minHousesInGroup) {
            return { 
                success: false, msg: `Будуйте рівномірно!` 
            };
        }
    
        return { success: true };
    }

    static canSell(playerIndex: number, targetCell: any, boardService: BoardService): { success: boolean; msg?: string} {
        
        if (targetCell.houses <= 0) return { success: false, msg: "Тут немає будинків!" };
    
        if (targetCell.ownerIndex !== playerIndex) {
            return { success: false, msg: "Це не ваша власність!" };
        }
    
        const groupCells = boardService.getCityGroup(targetCell.city);
        const maxHouses = Math.max(...groupCells.map(c => c.houses ?? 0));
        
        if (targetCell.houses < maxHouses) {
            return { success: false, msg: "Продавайте будинки рівномірно!" };
        }
    
        return { success: true };
    }
}