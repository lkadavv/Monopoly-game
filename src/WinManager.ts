export class WinManager {
    constructor(private game: any, private ui: any) {}

    public checkWinner(players: any[]): boolean {
        const activePlayers = players.filter(p => !p.isBankrupt);

        if (activePlayers.length === 1) {
            this.showWinModal(activePlayers[0]);
            return true;
        }
        return false;
    }

    private showWinModal(winner: any) {
        const modal = document.getElementById('deal-window'); 
        const textElem = document.getElementById('deal-text');
        const btnContainer = document.querySelector('.deal-buttons');

        if (modal && textElem && btnContainer) {
            modal.style.display = 'flex';
            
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
                window.location.reload();
            });
            
            btnContainer.appendChild(restartBtn);
        }
    }
}