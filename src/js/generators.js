import Team from './Team';

// бесконечный генератор персонажей каждый раз выдаёт случайный тип и уровень
// используем generator чтобы не создавать лишние объекты заранее
export function* characterGenerator(allowedTypes, maxLevel) {
  while (true) {
    const typeIndex = Math.floor(Math.random() * allowedTypes.length);
    const level = Math.floor(Math.random() * maxLevel) + 1; // от 1 до maxLevel включительно
    yield new allowedTypes[typeIndex](level);
  }
}

// создаёт команду из нужного количества персонажей
// allowedTypes массив классов, characterCount сколько создать
export function generateTeam(allowedTypes, maxLevel, characterCount) {
  const team = new Team();
  const generator = characterGenerator(allowedTypes, maxLevel);

  // просто берём нужное количество из генератора и добавляем в команду, сет внутри команды не даст добавить одного дважды, так что не нужно чекать дубли, оставляем реп за фактчекинг себе 
  for (let i = 0; i < characterCount; i++) {
    team.add(generator.next().value);
  }

  return team;
}