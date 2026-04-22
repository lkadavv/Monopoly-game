class CardProduct {
    public id: string = '';
    public description: string = '';
    public value: number = 0; 

    public show(): void {
        console.log(`Картка: ${this.id} | Опис: ${this.description} | Значення: ${this.value}`);
    }
}

export abstract class CardBuilder {
    protected card = new CardProduct();
    public abstract buildMetadata(id: string, desc: string): void;
    public abstract buildAction(val: number): void;
    public getResult(): CardProduct { return this.card; }
}

export class CommunityCardBuilder extends CardBuilder {
    public buildMetadata(id: string, desc: string): void {
        this.card.id = id;
        this.card.description = `${desc}`;
    }
    public buildAction(val: number): void {
        this.card.value = val;
    }
}

export class ChanceCardBuilder extends CardBuilder {
    public buildMetadata(id: string, desc: string): void {
        this.card.id = id;
        this.card.description = `${desc}`;
    }
    public buildAction(val: number): void {
        this.card.value = val;
    }
}