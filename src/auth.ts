let currentPlayers = 2;
const addBtn = document.querySelector('.addBtn') 
const playBtn = document.querySelector('.playBtn') as HTMLButtonElement || null;
const colors = ['#007bd8', '#ffdb28', '#e9162d', '#f28200', '#1fb819', '#00e1da', '#8f2be7', '#fb4fd9'];

function countPlayer(index: number): void{
    const container = document.getElementById('input-container');
    if(!container) return;

    for(let i =1; i<= index; i++){
        if(!document.getElementById(`player-input-${i}`)){
            const color = colors[i-1] || '#ccc';
            const newRow = createPlayerRow(i, color);
            container.appendChild(newRow);
        }
    }
}

function createPlayerRow(index: number, color: string): HTMLElement{
    const playerRow = document.createElement('div');
    playerRow.className = 'player-row';
    playerRow.id = `row-${index}`;

    const colorBox = document.createElement('div');
    colorBox.className = 'color-box';
    colorBox.style.backgroundColor = color;

    const input = document.createElement('input');
    input.id = `player-input-${index}`;
    input.type = 'text';
    input.value = `Player ${index}`;
    input.required = true;
    input.className = 'player-input';

    playerRow.addEventListener('contextmenu', (e: MouseEvent) => {
        e.preventDefault();
        removePlayerRow(playerRow, input);
    }); 
    playerRow.append(input, colorBox);
    return playerRow;
 }

function addPlayerRow(): void{
    if(currentPlayers < 8){
        currentPlayers++;
        countPlayer(currentPlayers);
    }
}

async function removePlayerRow(playerRow: HTMLElement, inputElement: HTMLInputElement): Promise<void>{

    const message = document.getElementById('modal-message');
    const confirmed = await removeConfirmation(inputElement);
    if(currentPlayers <= 2) return;
    if(confirmed){    
        playerRow.remove();
        currentPlayers--;
        reorderPlayers();
    }
}

function removeConfirmation(inputElement: HTMLInputElement): Promise<boolean> {
    const overlay = document.getElementById('modal-overlay');
    const message = document.getElementById('modal-message');
    const confirmBtn = document.getElementById('modal-confirm');
    const cancelBtn = document.getElementById('modal-cancel');

    if (!overlay || !message || !confirmBtn || !cancelBtn) {
        return Promise.resolve(false);
    }
    message.innerText = `Delete ${inputElement.value || inputElement.placeholder} ?`;
    overlay.style.display = 'flex';

    return new Promise((resolve) =>{
        const close = (result: boolean)=>{
            overlay.style.display = 'none';
            resolve(result);
        };
        confirmBtn.onclick = () => close(true);
        cancelBtn.onclick = () => close(false);

    });
  }

  function reorderPlayers(): void {
    const rows = document.querySelectorAll('.player-row');
    
    rows.forEach((row, index) => {
        const newIndex = index + 1;
        row.id = `row-${newIndex}`;
        
        const colorBox = row.querySelector('.color-box') as HTMLElement;
        if (colorBox) {
            colorBox.style.backgroundColor = colors[index] || '#ccc';
        }
        
        const input = row.querySelector('input') as HTMLInputElement;
        if (input) {
            const oldDefaultName = input.id.replace('player-input-', 'Player ');
            
            if (input.value === oldDefaultName) {
                input.value = `Player ${newIndex}`;
            }
            
            input.id = `player-input-${newIndex}`;
        }
    });
}

if (playBtn) {
    playBtn.onclick = (e: MouseEvent) => {
        e.preventDefault();

        const inputs = Array.from(document.querySelectorAll('.player-input')) as HTMLInputElement[];
        const allFilled = inputs.every(input => input.value.trim() !== "");

        if (allFilled) {
            const playerNames = inputs.map(input => input.value.trim());
            localStorage.setItem('monopolyPlayers', JSON.stringify(playerNames));
            window.location.href = 'board.html'; 
        } else {
            inputs.forEach(input => {
                if (input.value.trim() === "") {
                    input.style.borderColor = "red"; 
                    input.value = "Name";
                } else {
                    input.style.borderColor = ""; 
                }
            });
        }
    };
}

addBtn?.addEventListener('click',addPlayerRow);
countPlayer(currentPlayers);