export class Player {
    public balance: number = 1500;
    public position: number = 0;


    constructor(
        public readonly id: number,
        public readonly name: string,
        public readonly color: string,
        public jailAttempts: number,
        public inJail: boolean
        
    ) {}
}