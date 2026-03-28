import { Player } from './player';

export class UIManager {
    private statsContainer = document.getElementById('players-stats') as HTMLElement;
    private eventsContainer = document.getElementById('events-stats');
    private buyingWindow = document.querySelector('.container-2') as HTMLElement;
    private jailWindow = document.querySelector('.container-jail') as HTMLElement;
    private board = document.querySelector('.game-board');
    private cardDisplay = document.getElementById('card-display');
    private cardText = document.getElementById('card-text');
    private cardButton = document.getElementById('chance-button');

    renderPlayerCards(players: Player[]) {
        if (!this.statsContainer) return;
        this.statsContainer.innerHTML = ''; // Очищуємо старі дані
    
        players.forEach(player => {
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-card';
            playerDiv.innerHTML = `
                  <div style="display: flex; align-items: center; gap: 20px; width: 100%;">
                <div style="width: 20px; height: 20px; border-radius: 35%; background: ${player.color}"></div>
                <span style="font-weight: bold;">${player.name}</span>
                <span style="font-size: 0.8rem; color: #666; margin-left: auto; white-space: nowrap;">1500 UAH</span>
            </div>
            `;
            this.statsContainer.appendChild(playerDiv);
        });
    }

    addToLog(name: string, message: string) {
        if (!this.eventsContainer) return;
    
        if (this.eventsContainer.innerHTML.includes('...')) {
            this.eventsContainer.innerHTML = '';
        }
    
        const eventDiv = document.createElement('div');
        eventDiv.className = 'event-card';
        
        eventDiv.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
                <span style="font-weight: bold;">${name}</span>
                <span style="color: #eee; font-size: 0.9rem;">${message}</span>
            </div>
        `;
    
        this.eventsContainer.prepend(eventDiv);
    }

        
    createOwnerMarker(cellIndex: number, playerIndex: number, color: string, pos: { col: number, row: number }) {
        const board = document.querySelector('.game-board');
        if (!this.board) return;

        const marker = document.createElement('div');
        marker.style.gridColumn = String(pos.col);
        marker.style.gridRow = String(pos.row);
        marker.style.position = 'relative';
        marker.style.pointerEvents = 'none';
        marker.id = `owner-marker-${cellIndex}`;

        const line = document.createElement('div');
        line.style.position = 'absolute';
        line.style.backgroundColor = color;

        const thickness = '6px';
        
        if (cellIndex < 10) { 
            line.style.width = '100%'; 
            line.style.height = thickness; 
            line.style.bottom = '0'; 
        } else if (cellIndex < 20) { 
            line.style.width = thickness; 
            line.style.height = '100%'; 
            line.style.left = '0'; 
        } else if (cellIndex < 30) { 
            line.style.width = '100%'; 
            line.style.height = thickness; 
            line.style.top = '0'; 
        } else { 
            line.style.width = thickness; 
            line.style.height = '100%'; 
            line.style.right = '0'; 
        }
        marker.appendChild(line);
        this.board.appendChild(marker);
    }

    updateUIBalances(balances: number[]) {
        const cards = document.querySelectorAll('.player-card');
        cards.forEach((card, index) => {
            const balanceSpan = card.querySelector('span:last-child');
            if (balanceSpan) {
                balanceSpan.textContent = `${balances[index]} UAH`;
            }
        });
    }
    setJailWindowActive(active: boolean) {
        const window = document.querySelector('.container-jail');
        if (window) {
            active ? window.classList.add('active') : window.classList.remove('active');
        }
    }
    
    setBuyingWindowActive(active: boolean) {
        const window = document.querySelector('.container-2');
        if (window) {
            active ? window.classList.add('active') : window.classList.remove('active');
        }
    }

    createTokensUI(players: Player[], startPos: { col: number, row: number }) {
        const boardElement = this.board;
        if (!boardElement) return;

        players.forEach((player, index) => {
            const token = document.createElement('div');
            token.className = 'player-token';
            token.id = `token-${index}`;
            token.style.backgroundColor = player.color;
            
            // Використовуємо передані початкові координати
            token.style.gridColumn = String(startPos.col);
            token.style.gridRow = String(startPos.row);
            
            this.updateTokenOffset(token, index);
            boardElement.appendChild(token);
        });
    }
    updateTokenPosition(playerIdx: number, coords: { col: number, row: number }) {
        const token = document.getElementById(`token-${playerIdx}`);
        if (!token) return;

        token.style.gridColumn = String(coords.col);
        token.style.gridRow = String(coords.row);
        this.updateTokenOffset(token, playerIdx);
    }

    private updateTokenOffset(token: HTMLElement, index: number) {
        const offsetX = (index % 2) * 15 - 5;
        const offsetY = Math.floor(index / 2) * 15 - 15;
        token.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    }

    showCard(title: string, description: string, color: string = '#ffcc00') {
        if (!this.cardDisplay || !this.cardText || !this.cardButton) return;

        this.cardText.textContent = description;
        this.cardDisplay.style.borderColor = color; 
        this.cardButton.style.backgroundColor = color;
        this.cardDisplay.style.display = 'block';
    }
}
