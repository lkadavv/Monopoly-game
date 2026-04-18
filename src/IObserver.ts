export interface IPlayerObserver {
    update(balance: number, position: number, name: string,  id: number): void;
}