import themes from './themes'; // для удобства все темы в одном месте
import GamePlay from './GamePlay'; // все взаимодействия с полем через этот класс, он же отвечает за отрис и аним
import GameState from './GameState'; // храним все что нужно для сохранения и загрузки
import PositionedCharacter from './PositionedCharacter'; // обертка для перса с его позицией на поле, избегаем лишних массивов
import { generateTeam } from './generators'; // генерация команд по заданным классам и уровню сложности, возвращает обьект с методом toArray для удобства и перебора рендера
import Bowman from './characters/Bowman'; // с этого момента все предельно понятно 
import Swordsman from './characters/Swordsman';
import Magician from './characters/Magician';
import Vampire from './characters/Vampire';
import Undead from './characters/Undead';
import Daemon from './characters/Daemon';

export default class GameController {
  constructor(gamePlay, stateService) {
    this.gamePlay = gamePlay;
    this.stateService = stateService;
    this.gameState = new GameState();
    this.positionedCharacters = []; // все персонажи на поле с позициями
    this.selectedChar = null; // текущий выбранный юнит игрока
  }

  init() {
    this.gamePlay.drawUi(themes.prairie);

    // вешаем все обработчики сразу, потом они живут до конца игры
    this.gamePlay.addCellEnterListener(this.onCellEnter.bind(this));
    this.gamePlay.addCellLeaveListener(this.onCellLeave.bind(this));
    this.gamePlay.addCellClickListener(this.onCellClick.bind(this));

    this.gamePlay.addNewGameListener(this.onNewGame.bind(this));
    this.gamePlay.addSaveGameListener(this.onSaveGame.bind(this));
    this.gamePlay.addLoadGameListener(this.onLoadGame.bind(this));

    this.startNewGame();
  }

  startNewGame() {
    // сбрасываем всё в начальное состояние
    this.gameState.level = 1;
    this.gameState.turn = 'player';
    this.gameState.theme = themes.prairie;
    this.gameState.score = 0;

    this.positionedCharacters = [];
    this.selectedChar = null;

    // генерируем по две команды игрок и ии
    const playerTeam = generateTeam([Bowman, Swordsman, Magician], 1, 2);
    const aiTeam = generateTeam([Vampire, Undead, Daemon], 1, 2);

    this.placeTeams(playerTeam, aiTeam);
    this.redrawBoard();
  }

  redrawBoard() {
    // перерисовываем всё с нуля тему, позиции, и выделение если было
    this.gamePlay.drawUi(this.gameState.theme);
    this.gamePlay.redrawPositions(this.positionedCharacters);

    if (this.gameState.selected !== null) {
      this.gamePlay.selectCell(this.gameState.selected);
    }
  }

  placeTeams(playerTeam, aiTeam) {
    // игроки всегда в левых двух колонках, враги в правых
    playerTeam.toArray().forEach(char => this.placeRandomly(char, [0, 1]));
    aiTeam.toArray().forEach(char => this.placeRandomly(char, [6, 7]));
  }

  placeRandomly(character, columns) {
    let position;
    let attempts = 0;

    // крутимся пока не найдём свободную клетку, но не больше 100 раз на всякий случай
    do {
      const col = columns[Math.floor(Math.random() * columns.length)];
      const row = Math.floor(Math.random() * 8);
      position = row * 8 + col;
      attempts++;
    } while (this.isOccupied(position) && attempts < 100);

    // если за 100 попыток не нашли место что-то пошло не так, просто пропускаем
    if (attempts < 100) {
      this.positionedCharacters.push(new PositionedCharacter(character, position));
    }
  }

  isOccupied(index) {
    return this.positionedCharacters.some(p => p.position === index);
  }

  onCellClick(index) {
    // во время хода ии игнорируем все клики 
    if (this.gameState.turn !== 'player') return;

    const target = this.positionedCharacters.find(p => p.position === index);

    // кликнули по своему выделяем 
    if (target && this.isPlayerChar(target.character)) {
      this.selectCharacter(index, target);
      return;
    }

    // если уже кто-то выбран, пробуем атаковать или переместиться 
    if (this.selectedChar) {
      if (target && !this.isPlayerChar(target.character)) {
        // кликнули по врагу пробуем атаковать 
        if (this.canAttack(this.selectedChar.position, index, this.selectedChar.character.type)) {
          this.attack(this.selectedChar, target);
        } else {
          GamePlay.showError('слишком далеко для атаки');
        }
        return;
      }

      if (!target) {
        // кликнули по пустой клетке пробуем переместиться
        if (this.canMove(this.selectedChar.position, index, this.selectedChar.character.type)) {
          this.move(this.selectedChar, index);
        } else {
          GamePlay.showError('туда нельзя');
        }
        return;
      }
    }

    // кликнули по врагу без выбранного персонажа подсказываем
    if (target && !this.isPlayerChar(target.character)) {
      GamePlay.showError('сначала выбери своего персонажа');
    }
  }

  onCellEnter(index) {
    const target = this.positionedCharacters.find(p => p.position === index);

    // при наведении показываем характеристики персонажа в тултипе
    if (target) {
      const { level, attack, defence, health } = target.character;
      this.gamePlay.showCellTooltip(`🏆${level} ⚔${attack} 🛡${defence} ❤${health}`, index);
    }

    // если персонаж выбран подсвечиваем куда можно пойти или кого атаковать
    if (this.selectedChar) {
      const start = this.selectedChar.position;
      const charType = this.selectedChar.character.type;

      if (index === start) return; // hovering over himself, ignore (на английском звучит не так странно)

      if (target && !this.isPlayerChar(target.character)) {
        if (this.canAttack(start, index, charType)) {
          this.gamePlay.setCursor('crosshair');
          this.gamePlay.selectCell(index, 'red');
          return;
        }
      }

      if (!target) {
        if (this.canMove(start, index, charType)) {
          this.gamePlay.setCursor('pointer');
          this.gamePlay.selectCell(index, 'green');
          return;
        }
      }

      // свой персонаж просто меняем курсор 
      if (target && this.isPlayerChar(target.character)) {
        this.gamePlay.setCursor('pointer');
        return;
      }

      // всё остальное недоступно - запрещаем клик далее курсор 
      this.gamePlay.setCursor('not-allowed');
    }
  }

  onCellLeave(index) {
    this.gamePlay.hideCellTooltip(index);
    this.gamePlay.setCursor('auto');

    // снимаем подсветку, но только если это не выбранный персонаж чтобы не устраивать светошоу 
    if (this.gameState.selected !== index) {
      this.gamePlay.deselectCell(index);
    }
  }

  selectCharacter(index, target) {
    // снимаем предыдущее выделение если было 
    if (this.gameState.selected !== null) {
      this.gamePlay.deselectCell(this.gameState.selected);
    }

    this.selectedChar = target;
    this.gameState.selected = index;
    this.gamePlay.selectCell(index);
  }

  async attack(attacker, target) {
    // урон = атака минус защита, минимум 10% от атаки чтобы всегда был хоть какойто урон
    const damage = Math.max(
      attacker.character.attack - target.character.defence,
      attacker.character.attack * 0.1,
    );

    target.character.health -= damage;

    // сохраняем позицию до await — после асинхронной паузы ссылка на target может быть уже не актуальна
    const targetPosition = target.position;

    // ждём пока анимация урона отыграет, потом двигаемся дальше
    await this.gamePlay.showDamage(targetPosition, Math.round(damage));

    // убираем мёртвых с поля и перерисовываем
    if (target.character.health <= 0) {
      this.positionedCharacters = this.positionedCharacters.filter(
        p => p.position !== targetPosition,
      );
    }

    this.redrawBoard();
    this.resetSelection();

    const status = this.checkGameStatus();
    if (status === 'continue') {
      this.nextTurn();
    }
  }

  move(unit, newPosition) {
    unit.position = newPosition;
    this.redrawBoard();
    this.resetSelection();
    this.nextTurn();
  }

  canAttack(from, to, type) {
    const dist = this.getDist(from, to);
    return dist.max <= this.getRange(type, 'attack');
  }

  canMove(from, to, type) {
    const dist = this.getDist(from, to);

    // можно двигаться только по горизонтали, вертикали или диагонали макс на 4 клетки, но букву L рисовать не сможем :)
    // если dx и dy разные и оба не ноль, значит это неправильное направление хода, например 2 клетки по горизонтали и 1 по вертикали не по правилам
    if (dist.dx !== 0 && dist.dy !== 0 && dist.dx !== dist.dy) {
      return false;
    }

    return dist.max <= this.getRange(type, 'move');
  }

  // считаем расстояние между клетками через координаты строки и столбца облегчим себе жизнь при проверке диагональных ходов
  getDist(from, to) {
    const ax = from % 8;
    const ay = Math.floor(from / 8);
    const bx = to % 8;
    const by = Math.floor(to / 8);
    const dx = Math.abs(ax - bx);
    const dy = Math.abs(ay - by);
    return { dx, dy, max: Math.max(dx, dy) };
  }

  // возвращает дальность хода или атаки для данного типа персонажа 
  getRange(type, mode) {
    if (mode === 'move') {
      if (['swordsman', 'undead'].includes(type)) return 4;
      if (['bowman', 'vampire'].includes(type)) return 2;
      return 1; // magician и daemon ходят на 1 клетку, зато бьют на 4, + баланс
    }

    // дальность атаки обратная 265 строке маги и демоны бьют на 4клетки, лучники и вампиры на 2, а челики с мечами и нежить только вплотную
    if (['swordsman', 'undead'].includes(type)) return 1;
    if (['bowman', 'vampire'].includes(type)) return 2;
    return 4; // magician, daemon
  }

  isPlayerChar(char) {
    return ['bowman', 'swordsman', 'magician'].includes(char.type);
  }

  resetSelection() {
    if (this.gameState.selected !== null) {
      this.gamePlay.deselectCell(this.gameState.selected);
    }
    this.gameState.selected = null;
    this.selectedChar = null;
  }

  nextTurn() {
    this.gameState.turn = this.gameState.turn === 'player' ? 'ai' : 'player';

    if (this.gameState.turn === 'ai') {
      // небольшая задержка чтобы ход ии не был моментальным выглядит странно без неё 
      setTimeout(() => this.aiTurn(), 600);
    }
  }

  aiTurn() {
    const aiChars = this.positionedCharacters.filter(p => !this.isPlayerChar(p.character));
    const playerChars = this.positionedCharacters.filter(p => this.isPlayerChar(p.character));

    if (aiChars.length === 0 || playerChars.length === 0) return;

    let bestMove = null;
    let bestScore = -1;

    // перебираем все юниты ии и ищем лучший ход 
    aiChars.forEach(aiUnit => {
      // сначала пробуем атаковать кого нибудь приоритет по зоне добивание +крутость 
      playerChars.forEach(target => {
        if (this.canAttack(aiUnit.position, target.position, aiUnit.character.type)) {
          const damage = Math.max(
            aiUnit.character.attack - target.character.defence,
            aiUnit.character.attack * 0.1,
          );

          let score = 100;
          // добивание приоритет, даём большой бонус для ходов, которые могут убить игрока, чтобы ии не промахивался по слабым целям
          if (target.character.health <= damage) score += 500;
          // слабые враги чуть привлекательнее (баланс)
          score += (100 - target.character.health);

          if (score > bestScore) {
            bestScore = score;
            bestMove = { type: 'attack', unit: aiUnit, target };
          }
        }
      });

      // если атаковать некого пробуем подойти к самому слабому игроку а
      if (bestScore < 50) {
        const weakest = playerChars.reduce((res, obj) =>
          obj.character.health < res.character.health ? obj : res,
        playerChars[0]);

        // TODO: можно оптимизировать сейчас перебираем все 64 клетки для каждого юнита ии, но я бы не стал заморачиваться с оптимизацией пока не появится рил проблема с производительностью, а так код проще и понятнее это же учебка)
        for (let i = 0; i < 64; i++) {
          if (!this.isOccupied(i) && this.canMove(aiUnit.position, i, aiUnit.character.type)) {
            const currentDist = this.getDist(aiUnit.position, weakest.position).max;
            const newDist = this.getDist(i, weakest.position).max;

            if (newDist < currentDist) {
              const score = (currentDist - newDist) * 10;
              if (score > bestScore) {
                bestScore = score;
                bestMove = { type: 'move', unit: aiUnit, position: i };
              }
            }
          }
        }
      }
    });

    if (bestMove) {
      if (bestMove.type === 'attack') {
        this.attack(bestMove.unit, bestMove.target);
      } else {
        this.move(bestMove.unit, bestMove.position);
      }
    } else {
      // совсем некуда ходить пропускаем ход и показываем месс для наглядности
      this.nextTurn();
    }
  }

  checkGameStatus() {
    const playerAlive = this.positionedCharacters.some(p => this.isPlayerChar(p.character));
    const aiAlive = this.positionedCharacters.some(p => !this.isPlayerChar(p.character));

    if (!playerAlive) {
      GamePlay.showMessage('game over :(');
      this.startNewGame();
      return 'end';
    }

    if (!aiAlive) {
      this.levelUp();
      return 'levelup';
    }

    return 'continue';
  }

  levelUp() {
    this.gameState.level++;

    // 4 уровня максимум, потом победа и всё заново 
    if (this.gameState.level > 4) {
      GamePlay.showMessage('ты победил!');
      this.startNewGame();
      return;
    }

    GamePlay.showMessage(`уровень ${this.gameState.level}`);

    // меняем тему поля с каждым уровнем также тут пустыня, арктика, горы как по ТЗ
    const themesArray = [themes.prairie, themes.desert, themes.arctic, themes.mountain];
    this.gameState.theme = themesArray[(this.gameState.level - 1) % 4];

    // повышаем уровень всем выжившим 
    this.positionedCharacters.forEach(p => p.character.levelUp());

    // врагов с каждым уровнем становится больше не даем игроку долго сидеть на одном месте и скучать, так враги тоже могут проявить себя
    const enemyCount = this.gameState.level + 1;
    const aiTeam = generateTeam([Vampire, Undead, Daemon], this.gameState.level, enemyCount);

    // сохраняем выживших игрока, сбрасываем поле и расставляем заново
    const survivors = this.positionedCharacters.map(p => p.character);
    this.positionedCharacters = [];

    const playerTeam = { toArray: () => survivors };
    this.placeTeams(playerTeam, aiTeam);
    this.redrawBoard();

    this.gameState.turn = 'player';
  }

  onNewGame() {
    if (confirm('начать новую игру? прогресс потеряется')) {
      this.startNewGame();
    }
  }

  onSaveGame() {
    try {
      const saveData = {
        level: this.gameState.level,
        theme: this.gameState.theme,
        score: this.gameState.score,
        maxScore: this.gameState.maxScore,
        positions: this.positionedCharacters.map(p => ({
          pos: p.position,
          char: {
            level: p.character.level,
            attack: p.character.attack,
            defence: p.character.defence,
            health: p.character.health,
            type: p.character.type,
            className: p.character.constructor.name, // нужно чтобы при загрузке знать какой класс создавать
          },
        })),
      };

      this.stateService.save(saveData);
      GamePlay.showMessage('сохранено');
    } catch (e) {
      GamePlay.showError('не удалось сохранить, что-то пошло не так');
    }
  }

  onLoadGame() {
    try {
      const data = this.stateService.load();

      this.gameState.level = data.level;
      this.gameState.theme = data.theme;
      this.gameState.score = data.score || 0;
      this.gameState.maxScore = data.maxScore || 0;
      this.gameState.turn = 'player'; // всегда начинаем с хода игрока после загрузки

      // восстанавливаем персонажей по имени класса из сохранёнки
      const classMap = { Bowman, Swordsman, Magician, Vampire, Undead, Daemon };

      this.positionedCharacters = data.positions.map(item => {
        const CharClass = classMap[item.char.className];
        const character = new CharClass(item.char.level);

        // восстанавливаем характеристики вручную конструктор ставит дефолты для нового персонажа, нужно восстановить сохраненные значения
        character.health = item.char.health;
        character.attack = item.char.attack;
        character.defence = item.char.defence;

        return new PositionedCharacter(character, item.pos);
      });

      this.resetSelection();
      this.redrawBoard();
      GamePlay.showMessage('загружено');
    } catch (e) {
      GamePlay.showError('нет сохранения или оно сломано');
    }
  }
}