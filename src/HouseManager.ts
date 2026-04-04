import { HousePricingContext } from './HousePriceLogic';

export class HouseManager {
    static canBuild(player: any, targetCell: any, allCells: any[]): { success: boolean; msg?: string } {
        const groupCells = allCells.filter(c => c.group === targetCell.group);
        
        const ownsAll = groupCells.every(c => c.ownerId === player.id);
        if (!ownsAll) return { success: false, msg: "Спочатку зберіть усі картки цього кольору!" };

        if (targetCell.houses >= 5) return { success: false, msg: "Тут уже побудовано готель!" };

        const minHouses = Math.min(...groupCells.map(c => c.houses));
        if (targetCell.houses > minHouses) {
            return { success: false, msg: "Потрібно будувати рівномірно на всіх ділянках міста!" };
        }

        return { success: true };
    }

    static canSell(player: any, targetCell: any, allCells: any[]): { success: boolean; msg?: string} {
        // 1. Чи є взагалі будинки?
        if (targetCell.houses <= 0) return { success: false, msg: "Тут немає будинків!" };
    
        // 2. Чи це власність цього гравця?
        if (targetCell.ownerIndex !== player) {
            return { success: false, msg: "Це не ваша власність!" };
        }
    
        // 3. Логіка рівномірності (ваша логіка)
        const groupCells = allCells.filter(c => c.group === targetCell.group);
        const maxHouses = Math.max(...groupCells.map(c => c.houses));
        
        // Не можна продати на цій клітинці, якщо на сусідній по групі будинків більше
        if (targetCell.houses < maxHouses) {
            return { success: false, msg: "Продавайте будинки рівномірно (зменшуйте там, де їх найбільше)!" };
        }
    
        return { success: true };
    }
}