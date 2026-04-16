//Стратегія
import { BankruptcyManager } from './BankruptcyManager';

interface RentCalculator {
    calculate(cell: any, owner: any): number;
}

class HouseRentStrategy implements RentCalculator {
    private readonly MULTIPLIERS = [0.06, 0.30, 0.90, 2.50, 3.00, 4.00];

    calculate(cell: any): number {
        const houseCount = Math.min(cell.houses || 0, 5);
        return Math.floor(cell.price * this.MULTIPLIERS[houseCount]!);
    }
}

class RailwayRentStrategy implements RentCalculator {
    calculate(cell: any, owner: any): number {
        const count = owner.properties.filter((p: any) => p.type === 'railway').length;
        return 25 * (count || 1);
    }
}

class BusinessRentStrategy implements RentCalculator {
    calculate(cell: any, owner: any): number {
        const count = owner.properties.filter((p: any) => p.type === 'business').length;
        return 25 * (count || 1);
    }
}
export class Rent {
    
    private strategies: Record<string, RentCalculator> = {
        'property': new HouseRentStrategy(),
        'railway': new RailwayRentStrategy(),
        'business': new BusinessRentStrategy()
    };
    private bankruptcyManager: BankruptcyManager;


    constructor(private players: any[], private ui: any, private game: any) {
        this.bankruptcyManager = new BankruptcyManager(this.game, this.ui);
    }


    public payingRent(player: any, cell: any) {
        if (cell.ownerIndex === undefined || cell.ownerIndex === player.index) return;

        const owner = this.players[cell.ownerIndex];
        
        const strategy = this.strategies[cell.type] || this.strategies['property'];

        const rentAmount = strategy!.calculate(cell, owner);

        this.executeTransaction(player, owner, rentAmount);
    }
    
    private executeTransaction(tenant: any, owner: any, amount: number) {
        if (tenant.balance >= amount) {
            tenant.balance -= amount;
            owner.balance += amount;
            
            this.ui.updateUIBalances(this.players.map((p: any) => p.balance));
            this.ui.addToLog(tenant.name, `сплатив ${amount} грн ${owner.name}`);
        } else {
            tenant.balance -= amount; 
            owner.balance += amount; 
    
            this.ui.updateUIBalances(this.players.map((p: any) => p.balance));
            this.ui.addToLog(tenant.name, `не має достатньо коштів для сплати оренди!`);
    
            if (this.bankruptcyManager) {
                this.bankruptcyManager.checkFinancialCrisis(tenant.index, amount);
            }
        }
    }
}
