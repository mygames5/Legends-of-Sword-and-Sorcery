import { calcHealthLevel, calcTileType } from './utils';

// этот класс отвечает только за отрисовку и события — никакой игровой логики здесь нет
// вся логика в GameController, разделил чтобы не мешать всё в одну кучу
export default class GamePlay {
  constructor() {
    this.boardSize = 8;
    this.container = null;
    this.boardEl = null;
    this.cells = []; // массив всех dom-элементов клеток, нужен чтобы быстро находить по индексу

    // слушатели храним в массивах — можно добавить несколько колбэков на одно событие
    this.cellClickListeners = [];
    this.cellEnterListeners = [];
    this.cellLeaveListeners = [];
    this.newGameListeners = [];
    this.saveGameListeners = [];
    this.loadGameListeners = [];
  }

  // привязываем к реальному dom-элементу без этого ничего не заработает
  bindToDOM(container) {
    if (!(container instanceof HTMLElement)) {
      throw new Error('container is not HTMLElement');
    }
    this.container = container;
  }

  // полностью перерисовывает интерфейс кнопки и доску с нужной темой
  // вызывается при старте и при смене уровня
  drawUi(theme) {
    this.checkBinding();

    // затираем всё что было и рендерим заново проще чем точечно обновлять
    this.container.innerHTML = `
      <div class="controls">
        <button data-id="action-restart" class="btn">New Game</button>
        <button data-id="action-save" class="btn">Save Game</button>
        <button data-id="action-load" class="btn">Load Game</button>
      </div>
      <div class="board-container">
        <div data-id="board" class="board"></div>
      </div>
    `;

    // находим кнопки и вешаем обработчики заново после перерисовки
    this.newGameEl = this.container.querySelector('[data-id=action-restart]');
    this.saveGameEl = this.container.querySelector('[data-id=action-save]');
    this.loadGameEl = this.container.querySelector('[data-id=action-load]');

    this.newGameEl.addEventListener('click', event => this.onNewGameClick(event));
    this.saveGameEl.addEventListener('click', event => this.onSaveGameClick(event));
    this.loadGameEl.addEventListener('click', event => this.onLoadGameClick(event));

    this.boardEl = this.container.querySelector('[data-id=board]');

    // добавляем класс темы на доску css подхватывает нужные тайлы через переменные
    this.boardEl.classList.add(theme);

    // создаём 64 клетки и сразу вешаем на каждую три события
    for (let i = 0; i < this.boardSize ** 2; i += 1) {
      const cellEl = document.createElement('div');
      // calcTileType определяет угол это, грань или центр — для правильного тайла
      cellEl.classList.add('cell', 'map-tile', `map-tile-${calcTileType(i, this.boardSize)}`);
      cellEl.addEventListener('mouseenter', event => this.onCellEnter(event));
      cellEl.addEventListener('mouseleave', event => this.onCellLeave(event));
      cellEl.addEventListener('click', event => this.onCellClick(event));
      this.boardEl.appendChild(cellEl);
    }

    // сохраняем ссылки на клетки чтобы потом не делать querySelectorAll каждый раз
    this.cells = Array.from(this.boardEl.children);
  }

  // очищает все клетки и заново рисует персонажей на их позициях
  redrawPositions(positions) {
    // сначала чистим всё — проще чем отслеживать кто переместился
    for (const cell of this.cells) {
      cell.innerHTML = '';
    }

    for (const position of positions) {
      const cellEl = this.boardEl.children[position.position];

      // div персонажа картинка через css по классу типа (bowman, vampire и т.д.)
      const charEl = document.createElement('div');
      charEl.classList.add('character', position.character.type);

      // полоска хп — фон тёмный, поверх цветной индикатор на нужную ширину
      const healthEl = document.createElement('div');
      healthEl.classList.add('health-level');

      const healthIndicatorEl = document.createElement('div');
      // calcHealthLevel возвращает 'high', 'normal' или 'critical' от этого зависит цвет
      healthIndicatorEl.classList.add(
        'health-level-indicator',
        `health-level-indicator-${calcHealthLevel(position.character.health)}`,
      );
      healthIndicatorEl.style.width = `${position.character.health}%`;

      healthEl.appendChild(healthIndicatorEl);
      charEl.appendChild(healthEl);
      cellEl.appendChild(charEl);
    }
  }

  // методы ниже просто добавляют колбэки в массивы подписка на события
  // сделано так чтобы GameController мог слушать события не зная про dom

  addCellEnterListener(callback) {
    this.cellEnterListeners.push(callback);
  }

  addCellLeaveListener(callback) {
    this.cellLeaveListeners.push(callback);
  }

  addCellClickListener(callback) {
    this.cellClickListeners.push(callback);
  }

  addNewGameListener(callback) {
    this.newGameListeners.push(callback);
  }

  addSaveGameListener(callback) {
    this.saveGameListeners.push(callback);
  }

  addLoadGameListener(callback) {
    this.loadGameListeners.push(callback);
  }

  // внутренние обработчики dom событий переводят их в индекс клетки и дёргают колбэки
  onCellEnter(event) {
    event.preventDefault();
    // indexOf по массиву cells находим порядковый номер клетки
    const index = this.cells.indexOf(event.currentTarget);
    this.cellEnterListeners.forEach(o => o.call(null, index));
  }

  onCellLeave(event) {
    event.preventDefault();
    const index = this.cells.indexOf(event.currentTarget);
    this.cellLeaveListeners.forEach(o => o.call(null, index));
  }

  onCellClick(event) {
    const index = this.cells.indexOf(event.currentTarget);
    this.cellClickListeners.forEach(o => o.call(null, index));
  }

  onNewGameClick(event) {
    event.preventDefault();
    this.newGameListeners.forEach(o => o.call(null));
  }

  onSaveGameClick(event) {
    event.preventDefault();
    this.saveGameListeners.forEach(o => o.call(null));
  }

  onLoadGameClick(event) {
    event.preventDefault();
    this.loadGameListeners.forEach(o => o.call(null));
  }

  // статические потому что не нужен экземпляр просто показываем сообщение
  // TODO: заменить alert на нормальный попап когданибудь
  static showError(message) {
    alert(message);
  }

  static showMessage(message) {
    alert(message);
  }

  // сначала снимаем старую подсветку, потом ставим новую иначе классы накапливаются
  selectCell(index, color = 'yellow') {
    this.deselectCell(index);
    this.cells[index].classList.add('selected', `selected-${color}`);
  }

  deselectCell(index) {
    const cell = this.cells[index];
    // убираем все классы которые начинаются на 'selected' и базовый и цветной сразу
    cell.classList.remove(...Array.from(cell.classList).filter(o => o.startsWith('selected')));
  }

  // тултип через атрибут title браузер сам его показывает при наведении, ничего не нужно делать
  showCellTooltip(message, index) {
    this.cells[index].title = message;
  }

  hideCellTooltip(index) {
    this.cells[index].title = '';
  }

  // показывает цифру урона над клеткой и ждёт конца анимации
  // возвращает промис чтобы можно было await-ить в attack()
  showDamage(index, damage) {
    return new Promise((resolve) => {
      const cell = this.cells[index];
      const damageEl = document.createElement('span');
      damageEl.textContent = damage;
      damageEl.classList.add('damage');
      cell.appendChild(damageEl);

      // как только анимация закончилась убираем элемент и резолвим промис
      damageEl.addEventListener('animationend', () => {
        cell.removeChild(damageEl);
        resolve();
      });
    });
  }

  setCursor(cursor) {
    this.boardEl.style.cursor = cursor;
  }

  // вызываем в начале методов которым нужен dom лучше упасть с понятной ошибкой
  checkBinding() {
    if (this.container === null) {
      throw new Error('GamePlay not bind to DOM');
    }
  }
}