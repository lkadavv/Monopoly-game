//Стратегія
import { BankruptcyManager } from './BankruptcyManager';
import { MonopolyGame } from './MonopolyGame';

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
        if (!owner || !owner.properties) {
            return 25; 
        }

        const count = owner.properties.filter((p: any) => p.type === 'railway').length;
        return 25 * Math.pow(2, count - 1);
    }
}

class BusinessRentStrategy implements RentCalculator {
    calculate(cell: any, owner: any): number {
        if (!owner || !owner.properties) {
            return 25; 
        }

        const count = owner.properties.filter((p: any) => p.type === 'business').length;
        return 25 * Math.pow(2, count - 1);
    }
}
export class Rent {
    
    private strategies: Record<string, RentCalculator> = {
        'property': new HouseRentStrategy(),
        'railway': new RailwayRentStrategy(),
        'business': new BusinessRentStrategy()
    };
    private bankruptcyManager: BankruptcyManager;


    constructor(private players: any[], private ui: any, private game: MonopolyGame) {
        this.bankruptcyManager = new BankruptcyManager(this.game, this.ui);
        this.game = game;
    }



    public payingRent(player: any, cell: any) {
        if (cell.ownerIndex === undefined || cell.ownerIndex === player.id) return;

        const owner = this.game.players[cell.ownerIndex];
        
        const strategy = this.strategies[cell.type] || this.strategies['property'];

        const rentAmount = strategy!.calculate(cell, owner);

        this.executeTransaction(player, owner, rentAmount);
    }
    
    private executeTransaction(tenant: any, owner: any, amount: number) {
        if (!tenant) return;
        tenant.balance -= amount;

        if (owner) {
            owner.balance += amount;
            this.ui.addToLog(tenant.name, `сплатив ${amount} UAH оренди гравцю ${owner.name}`);
        } 


        if (this.bankruptcyManager) {
            this.bankruptcyManager.checkFinancialCrisis(tenant.id);
        }
    }
}
