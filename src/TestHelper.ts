// TestHelper.ts
import { HouseManager } from './HouseManager';

export class TestHelper {
    private game: any; // Посилання на ваш основний клас MonopolyGame

    constructor(gameInstance: any) {
        this.game = gameInstance;
    }

    forceGiveCity(playerIndex: number, cityName: string) {
        // Отримуємо клітинки через екземпляр гри
        const cityCells = this.game.boardCells.filter((c: any) => c.city === cityName);
        
        cityCells.forEach((cell: any) => {
            cell.ownerIndex = playerIndex;
            // Викликаємо UI через головний клас
            this.game.ui.updateCellOwner(cell.index, playerIndex);
        });

        this.game.ui.addToLog("DEBUG", `Гравцеві ${this.game.players[playerIndex].name} віддано місто ${cityName}`);
        this.game.updateControlButtons();
    }

    runHouseTestingScenario() {
        console.log("=== ЗАПУСК ТЕСТУ БУДИНКІВ ===");
        
        this.forceGiveCity(0, "Житомир");
        
        const testCell = this.game.boardCells.find((c: any) => c.city === "Житомир");
        if (!testCell) return;

        const check1 = HouseManager.canBuild(0, testCell, this.game.boardCells);
        console.log("Тест 1 (Очікуємо true):", check1.success, check1.msg);

        testCell.houses = 1;
        const check2 = HouseManager.canBuild(0, testCell, this.game.boardCells);
        console.log("Тест 2 (Очікуємо false - нерівномірно):", check2.success, check2.msg);
    }
    setupTestMonopolies() {
        console.log("Запуск повної приватизації для Гравця 0...");
    
        if (!this.game.boardCells) {
            console.error("Помилка: boardCells не знайдено!");
            return;
        }
    
        const allCells = Object.values(this.game.boardCells);
        const player = this.game.players[0];
        const color = player?.color || '#ff0000';
         // Влада
    
        allCells.forEach((cell: any) => {
            if (cell.type === 'property' || cell.type === 'business' || cell.type === 'railway') {
                cell.ownerIndex = 0;
    
                if (cell.index !== undefined) {
                    // 1. Оновлюємо базовий візуал власника
                    this.game.ui.updateCellOwner(cell.index, 0);
    
                    // 2. ВІДМАЛЬОВКА МАРКЕРА (ЛІНІЇ)
                    // Отримуємо координати клітинки з DOM, щоб передати їх у маркер
                    const cellElement = document.querySelector(`.cell[data-index="${cell.index}"]`) as HTMLElement;
                    if (cellElement) {
                        const col = cellElement.style.gridColumn;
                        const row = cellElement.style.gridRow;
    
                        // Викликаємо твій метод створення лінії
                        // Переконайся, що метод createOwnerMarker доступний через this.game.ui
                        this.game.ui.createOwnerMarker(
                            cell.index, 
                            0, 
                            color, 
                            { col: parseInt(col), row: parseInt(row) }
                        );
                    }
                }
            }
        });
    
        this.game.ui.renderPlayerCards(this.game.players);
        this.game.updateControlButtons();
        this.game.ui.addToLog("DEBUG", "Усі поля передано Гравцю 0, маркери встановлено");
    }
}