import { GameState } from "./MonopolyGame";
export class WinManager {
    constructor(private game: any, private ui: any) {}

    public checkWinner(players: any[]): boolean {
        const activePlayers = players.filter(p => p && p.isBankrupt === false);

        console.log("Активних гравців залишилось:", activePlayers.length); // Перевір це в F12
    
        if (activePlayers.length === 1) {
            this.game.setGameState(GameState.GAME_OVER || 0);
            this.showWinModal(activePlayers[0]);
            return true;
        }
        return false;
    }

    private showWinModal(winner: any) {
        console.log("Спроба показати вікно перемоги для:", winner.name);
        const modal = document.getElementById('deal-window'); 
        const textElem = document.getElementById('deal-text');
        const btnContainer = document.querySelector('.modal-buttons');

        if (!modal || !textElem || !btnContainer) {
            console.error("Елементи модального вікна не знайдені в DOM!");
            alert(`ПЕРЕМОГА! ГРАВЕЦЬ ${winner.name} ВИГРАВ!`);
            return;
        }

        if (modal && textElem && btnContainer) {
            modal.style.display = 'flex';
            modal.style.zIndex = '9999';
            modal.classList.add('active');
            
            textElem.innerHTML = `
                <div class="win-announcement">
                    <h2 class="win-title">ПЕРЕМОГА!</h2>
                    <p class="win-message">Гравець <strong>${winner.name}</strong> став монополістом!</p>
                    <p class="win-balance">Фінальний капітал: ${winner.balance} грн</p>
                </div>
            `;
            
            btnContainer.innerHTML = ''; 
            
            const restartBtn = document.createElement('button');
            restartBtn.className = 'restart-btn'; 
            restartBtn.textContent = 'Грати знову';
            
            restartBtn.addEventListener('click', () => {
                window.location.href = 'auth.html'; 
            });
            
            btnContainer.appendChild(restartBtn);
        }
    }
}