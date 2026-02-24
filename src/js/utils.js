// определяет тип тайла по его индексу нужно чтобы прицепить правильный css-класс
// поле 8х8, индексы идут слева направо, сверху вниз (как строки текста)
export function calcTileType(index, boardSize) {
  // сначала проверяем угловые клетки, их всего 4
  if (index === 0) return 'top-left';
  if (index === boardSize - 1) return 'top-right';
  if (index === boardSize * boardSize - boardSize) return 'bottom-left';
  if (index === boardSize * boardSize - 1) return 'bottom-right';

  // грани клетки по периметру, но не углы
  if (index < boardSize) return 'top';
  if (index >= boardSize * (boardSize - 1)) return 'bottom';
  if (index % boardSize === 0) return 'left';
  if ((index + 1) % boardSize === 0) return 'right';

  // всё остальное — центр
  return 'center';
}

// возвращает строку для css-класса индикатора здоровья в зависимости от текущего здоровья перса
// пороги подбирал на глаз, при 15 уже реально плохо 
export function calcHealthLevel(health) {
  if (health < 15) return 'critical';
  if (health < 50) return 'normal';
  return 'high';
}