export class Player {
    public balance: number = 1500;
    public position: number = 0;
    public properties: any[] = [];
    public bankruptcyTimer: number = 0;
    public isBankrupt: boolean = false;

    constructor(
        public readonly id: number,
        public readonly name: string,
        public readonly color: string,
        public jailAttempts: number,
        public inJail: boolean
        
    ) {}

    addProperty(cell: any) {
        this.properties.push(cell);
    }

    canAfford(amount: number): boolean {
        return this.balance >= amount;
    }
}