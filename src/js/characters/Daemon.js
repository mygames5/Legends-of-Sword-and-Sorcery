import Character from '../Character';

export default class Daemon extends Character {
  constructor(level) {
    super(level, 'daemon');
    // базовые параметры демона 
    this.attack = 10;
    this.defence = 10;
  }
}