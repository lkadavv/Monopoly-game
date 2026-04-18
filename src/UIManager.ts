import { Player } from './player';
import { BoardService } from './boardFacade/BoardService'; 
import type { IPlayerObserver } from './IObserver.js';
import { SoundProxy } from './SoundProxy.js';

export class UIManager implements IPlayerObserver {
    private statsContainer = document.getElementById('players-stats') as HTMLElement;
    private eventsContainer = document.getElementById('events-stats');
    private board = document.querySelector('.game-board');
    private cardDisplay = document.getElementById('card-display');
    private cardText = document.getElementById('card-text');
    private cardButton = document.getElementById('chance-button');
    private boardService: BoardService;

    constructor(boardService: BoardService) {
        this.boardService = boardService;
    }


    public update(balance: number, position: number, name: string, id: number): void {
        const card = document.getElementById(`card-player-${id}`);
        if (!card) return;
        const balanceElem = card.querySelector('.player-balance');
        if (!balanceElem) return;
        const currentDisplayBalance = parseInt(balanceElem.textContent || "0");
        if (currentDisplayBalance !== balance) {
            balanceElem.textContent = `${balance} грн`;

        SoundProxy.getInstance().playSound('money');

        const color = balance > currentDisplayBalance ? 'green' : 'red';
        balanceElem.animate([
            { transform: 'scale(1)', color: 'inherit' },
            { transform: 'scale(1.1)', color: color},
            { transform: 'scale(1)', color: 'inherit' }
        ], { duration: 400 });

        } 
    }

    createCellsUI() {
        if (!this.board) return;
    
        const existingCells = this.board.querySelectorAll('.cell');
        existingCells.forEach(c => c.remove());
    
        for (let i = 0; i < 40; i++) {
            const cellData = this.boardService.getCell(i);
            if (!cellData) continue;
    
            const cellEl = document.createElement('div');
            cellEl.className = 'cell';
            cellEl.setAttribute('data-index', i.toString());
            cellEl.setAttribute('data-type', cellData.type);
            
            const pos = this.boardService.getPosition(i);
            cellEl.style.gridColumn = String(pos.col);
            cellEl.style.gridRow = String(pos.row);
    
            this.board.appendChild(cellEl);
        }
    }
    
    renderPlayerCards(players: Player[]) {
        if (!this.statsContainer) return;
        this.statsContainer.innerHTML = ''; 
        
        players.forEach(player => {
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-card';
            playerDiv.id = `card-player-${player.id}`;
            playerDiv.innerHTML = `
                <div style="display: flex; align-items: center; gap: 20px; width: 100%;">
                    <div style="width: 20px; height: 20px; border-radius: 35%; background: ${player.color}"></div>
                    <span class="player-name" style="font-weight: bold;">${player.name}</span>
                    <span class="player-balance" style="font-size: 0.8rem; color: #666; margin-left: auto; white-space: nowrap;">
                        ${player.balance} UAH
                    </span>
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
           <div style="display: flex; align-items: flex-start; width: 100%; margin-bottom: 8px;">
            <span style="
                font-weight: bold; 
                color: #e5ede3; 
                display: inline-block; 
                min-width: 90px; 
                margin-right: 15px;
                flex-shrink: 0;
            ">${name}:</span>
            <span style="color: #e5ede3; line-height: 1.3; word-break: break-word;">${message}</span>
        </div>
        `;
    
        this.eventsContainer.prepend(eventDiv);
    }
   
    createOwnerMarker(cellIndex: number, playerIndex: number, color: string, pos: { col: number, row: number }) {
        const board = document.querySelector('.game-board');
        if (!board) return;

        const marker = document.createElement('div');
        marker.style.gridColumn = String(pos.col);
        marker.style.gridRow = String(pos.row);
        marker.style.position = 'relative';
        marker.style.pointerEvents = 'none';
        marker.id = `owner-marker-${cellIndex}`;

        const line = document.createElement('div');
        line.style.backgroundColor = color;
        line.className = 'owner-line';
        line.style.position = 'absolute';
        line.style.display = 'flex';
        line.style.justifyContent = 'center';
        line.style.alignItems = 'center';
        line.style.gap = '2px';

        const thickness = '15px';
        const offset = '14px';
        
        if (cellIndex < 10) { 
            line.style.width = '100%'; 
            line.style.height = thickness; 
            line.style.bottom = `-${offset}`; 
        } else if (cellIndex < 20) { 
            line.style.width = thickness; 
            line.style.height = '100%'; 
            line.style.left = `-${offset}`; 
        } else if (cellIndex < 30) { 
            line.style.width = '100%'; 
            line.style.height = thickness; 
            line.style.top = `-${offset}`; 
        } else { 
            line.style.width = thickness; 
            line.style.height = '100%'; 
            line.style.right = `-${offset}`; 
        }

        const houseContainer = document.createElement('div');
        houseContainer.className = 'house-container';
        line.appendChild(houseContainer);
        marker.appendChild(line);
        board.appendChild(marker);
    }

    removeOwnerMarker(cellIndex: number) {
        const marker = document.getElementById(`owner-marker-${cellIndex}`);
        if (marker) {
            marker.remove();
        } else {
            console.warn(`Маркер для клітинки ${cellIndex} не знайдено`);
        }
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
        SoundProxy.getInstance().playSound('move');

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

    drawHouse(cellIndex: number, count: number) {
        const marker = document.getElementById(`owner-marker-${cellIndex}`);
        if (!marker) return;
    
        const houseContainer = marker.querySelector('.house-container') as HTMLElement;
        if (!houseContainer) return;
    
        houseContainer.innerHTML = '';
    
        if (count === 5) {
            const hotel = document.createElement('div');
            hotel.className = 'hotel-shape';
            houseContainer.appendChild(hotel);
        } else {
            for (let i = 0; i < count; i++) {
                const house = document.createElement('div');
                house.className = 'house-shape';
                houseContainer.appendChild(house);
            }
        }
    }

    public showDealModal = (
        senderName: string, 
        receiverName: string, 
        offeredCellName: string, 
        requestedCellName: string,
        onConfirm: () => void,
        onCancel: () => void
    ) => {
        const modal = document.getElementById('deal-window');
        const textElem = document.getElementById('deal-text');
        if (!modal || !textElem) return;

        textElem.innerHTML = `
            <strong>${senderName}</strong> пропонує обмін:<br>
            Ви віддаєте: <span style="color:red">${requestedCellName}</span><br>
            Ви отримуєте: <span style="color:green">${offeredCellName}</span>
        `;

        modal.style.display = 'flex';

        const confirmBtn = document.getElementById('confirm-deal-btn');
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                modal.style.display = 'none';
                onConfirm();
            };
        }

        const cancelBtn = document.getElementById('cancel-deal-btn');
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                modal.style.display = 'none';
                onCancel();
            };
        }
    }
}
