import Character from './Character';

// обёртка над персонажем — добавляет позицию на поле
// отдельный класс чтобы не пихать позицию прямо в Character,
// ведь один и тот же персонаж теоретически мог бы стоять в разных местах
export default class PositionedCharacter {
  constructor(character, position) {
    // защита от случайных ошибок бывало что передавало просто объект
    if (!(character instanceof Character)) {
      throw new Error('character must be instance of Character or its children');
    }

    if (typeof position !== 'number') {
      throw new Error('position must be a number');
    }

    this.character = character;
    this.position = position; // индекс клетки от 0 до 63
  }
}