import Character from '../Character';

export default class Vampire extends Character {
  constructor(level) {
    super(level, 'vampire');
    // базовые параметры вампира
    this.attack = 25;
    this.defence = 25;
  }
}