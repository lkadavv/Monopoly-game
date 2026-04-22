import { CardBuilder } from "./CardBuilder";

export class CardDirector {
    public construct(builder: CardBuilder, id: string, desc: string, val: number): void {
        builder.buildMetadata(id, desc);
        builder.buildAction(val);
    }
}