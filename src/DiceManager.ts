import { SoundProxy } from './SoundProxy';

export class DiceManager {
    private dice1 = document.getElementById('dice1');
    private dice2 = document.getElementById('dice2');
    private rollButton = document.querySelector('.roll') as HTMLButtonElement;

    public async roll(): Promise<{total: number, isDouble: boolean}> {

        const r1 = Math.floor(Math.random() * 6) + 1;
        const r2 = Math.floor(Math.random() * 6) + 1;
       //const r1 =1;
       // const r2 =2;

        const isDouble = (r1 === r2);

        this.animate(this.dice1, r1);
        this.animate(this.dice2, r2);

        return new Promise(resolve => {
            setTimeout(() => resolve({total: r1 + r2, isDouble}), 1100);
        });
    }

    private animate(dice: HTMLElement | null, value: number) {
        if (!dice) return;
        SoundProxy.getInstance().playSound('dices');
        dice.style.animation = 'rolling 1s';
        
        setTimeout(() => {
            const rotations: Record<number, string> = {
                1: 'rotateX(0deg) rotateY(0deg)',
                2: 'rotateX(-90deg) rotateY(0deg)',
                3: 'rotateX(0deg) rotateY(90deg)',
                4: 'rotateX(0deg) rotateY(-90deg)',
                5: 'rotateX(90deg) rotateY(0deg)',
                6: 'rotateX(180deg) rotateY(0deg)'
            };
            dice.style.transform = rotations[value] || '';
            dice.style.animation = 'none';
        }, 1000);
    }

    public setEnabled(enabled: boolean) {
        if (this.rollButton) {
            this.rollButton.disabled = !enabled;
            this.rollButton.classList.toggle('hidden', !enabled);
        }
    }

}