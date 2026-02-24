// команда персонажей, сет внутри чтобы случайно не добавить одного дважды
export default class Team {
  constructor() {
    this.members = new Set();
  }

  add(character) {
    // сет сам проверяет дубли по ссылке если тот же объект уже есть, ошибка
    if (this.members.has(character)) {
      throw new Error('такой персонаж уже в команде');
    }
    this.members.add(character);
  }

  // удобно когда надо добавить сразу несколько через ...spread
  addAll(...characters) {
    characters.forEach((character) => this.members.add(character));
  }

  // возвращаем обычный массив, с сетом-ом работать неудобно снаружи поэтому так, вместо [...this.members] или Array.from(this.members) можно просто вызывать этот метод и будет красиво и понятно и вообще прекрасно
  toArray() {
    return Array.from(this.members);
  }
}