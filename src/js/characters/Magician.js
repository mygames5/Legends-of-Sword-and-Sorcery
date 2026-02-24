import Character from '../Character';

export default class Magician extends Character {
  constructor(level) {
    super(level, 'magician');
    // базовые параметры мага
    this.attack = 10;
    this.defence = 40;
  }
}