// хранит всё текущее состояние игры уровень, ход, очки и выбранную клетку
// по сути просто объект с дефолтами, но вынес в класс чтобы было удобнее
export default class GameState {
  constructor() {
    this.turn = 'player'; // кто сейчас ходит 'игрок' или 'ии'
    this.level = 1;
    this.theme = 'prairie'; // текущая тема поля
    this.score = 0;
    this.maxScore = 0; // рекорд, сохраняется между играми
    this.selected = null; // индекс выделенной клетки, нулл если ничего не выбрано
  }

  // восстанавливает объект из сохраненки просто копируем поля
  // надо бы добавить проверку что все поля есть, но пока и так работает
  static from(object) {
    const state = new GameState();
    state.turn = object.turn;
    state.level = object.level;
    state.theme = object.theme;
    state.score = object.score;
    state.maxScore = object.maxScore;
    return state;
  }
}