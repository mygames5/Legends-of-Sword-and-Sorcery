import Character from '../Character';

export default class Bowman extends Character {
  constructor(level) {
    super(level, 'bowman');
    // базовые параметры лучника
    this.attack = 25;
    this.defence = 25;
  }
}