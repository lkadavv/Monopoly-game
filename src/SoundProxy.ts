interface ISoundService {
    playSound(action: 'move' | 'money'): void;
}

class RealSoundService implements ISoundService {

    private moveSound: HTMLAudioElement;
    private moneySound: HTMLAudioElement;
    private dicesSound: HTMLAudioElement;

    constructor() {
        this.moveSound = new Audio(new URL('./assets/sounds/move.mp3', import.meta.url).toString());
        this.moneySound = new Audio(new URL('./assets/sounds/money.mp3', import.meta.url).toString());
        this.dicesSound = new Audio(new URL('./assets/sounds/dices.mp3', import.meta.url).toString());

        this.moveSound.load();
        this.moneySound.load();
    }

    public playSound(action: 'move' | 'money' | 'dices'): void {
        const soundsMap: Record<string, HTMLAudioElement> = {
            'move': this.moveSound,
            'money': this.moneySound,
            'dices': this.dicesSound
        };
    
        const sound = soundsMap[action];
        
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(e => {
                console.warn(`Аудіо ${action} заблоковано або не знайдено:`, e.message);
            });
        }
    }

}

export class SoundProxy implements ISoundService {
    private static instance: SoundProxy;
    private realService: RealSoundService | null = null;
    private isMuted: boolean = false; 

    private constructor() {}

    public static getInstance(): SoundProxy {
        if (!SoundProxy.instance) {
            SoundProxy.instance = new SoundProxy();
        }
        return SoundProxy.instance;
    }

    public toggleMute(): boolean {
        this.isMuted = !this.isMuted;
        console.log("Звук зараз:", this.isMuted ? "ВИМК" : "УВІМК");
        return this.isMuted;
    }

  
    public playSound(action: 'move' | 'money' | 'dices'): void {

        if (this.isMuted) {
            return; 
        }

        if (!this.realService) {
            this.realService = new RealSoundService();
        }

        this.realService.playSound(action);
    }
}