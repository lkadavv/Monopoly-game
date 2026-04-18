import type { IPlayerObserver } from './IObserver.js';
export class Player {
    private observers: IPlayerObserver[] = [];

    private _balance: number = 1500;
    private _position: number = 0;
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

    public attach(observer: IPlayerObserver) {
        this.observers.push(observer);
    }

    get balance(): number { return this._balance; }
    set balance(value: number) {
        this._balance = value;
        this.notify();
    }

    get position(): number { return this._position; }
    set position(value: number) {
        this._position = value;
        this.notify();
    }

    private notify() {
        this.observers.forEach(obs => 
            obs.update(this._balance, this._position, this.name, this.id)
        );
    }
}