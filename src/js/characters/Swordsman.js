import Character from '../Character';

export default class Swordsman extends Character {
  constructor(level) {
    super(level, 'swordsman');
    // базовые параметры мечника
    this.attack = 40;
    this.defence = 10;
  }
}