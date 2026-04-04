interface PricingStrategy {
    getHousePrice(): number;
}

class BottomSidePrice implements PricingStrategy { getHousePrice() { return 50; } }
class LeftSidePrice implements PricingStrategy { getHousePrice() { return 100; } }
class TopSidePrice implements PricingStrategy { getHousePrice() { return 150; } }
class RightSidePrice implements PricingStrategy { getHousePrice() { return 200; } }

export class HousePricingContext {
    private static strategies: Record<number, PricingStrategy> = {
        0: new BottomSidePrice(), 
        1: new LeftSidePrice(),  
        2: new TopSidePrice(),   
        3: new RightSidePrice()   
    };

    static getPrice(cellIndex: number): number {
        const side = Math.floor(cellIndex / 10);
        return this.strategies[side]!.getHousePrice();
    }
}