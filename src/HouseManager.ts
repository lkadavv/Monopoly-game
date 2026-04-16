import { HousePricingContext } from './HousePriceLogic';

export class HouseManager {
    static canBuild(playerIndex: number, targetCell: any, allCells: any[]): { success: boolean; msg?: string } {
        const groupCells = allCells.filter(c => c.city === targetCell.city);
        
        const ownsAll = groupCells.every(c => c.ownerIndex === playerIndex);
        if (!ownsAll) return { success: false, msg: "Зберіть усі картки міста!" };
    
        const currentHouses = targetCell.houses || 0;
        if (currentHouses >= 5) return { success: false, msg: "Тут уже максимум будинків!" };
    
        const minHousesInGroup = Math.min(...groupCells.map(c => c.houses || 0));
    
        if (currentHouses > minHousesInGroup) {
            return { 
                success: false, 
                msg: `Будуйте рівномірно!` 
            };
        }
    
        return { success: true };
    }

    static canSell(playerIndex: number, targetCell: any, allCells: any[]): { success: boolean; msg?: string} {
        if (targetCell.houses <= 0) return { success: false, msg: "Тут немає будинків!" };
    
        if (targetCell.ownerIndex !== playerIndex) {
            return { success: false, msg: "Це не ваша власність!" };
        }
    
        const groupCells = allCells.filter(c => c.city === targetCell.city);
        const maxHouses = Math.max(...groupCells.map(c => c.houses));
        
        if (targetCell.houses < maxHouses) {
            return { success: false, msg: "Продавайте будинки рівномірно (зменшуйте там, де їх найбільше)!" };
        }
    
        return { success: true };
    }
}