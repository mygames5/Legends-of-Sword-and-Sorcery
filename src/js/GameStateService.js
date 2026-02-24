// сервис для сохранения и загрузки через localStorage
// принимает storage снаружи, чтобы можно было подменить на моках в тестах
export default class GameStateService {
  constructor(storage) {
    this.storage = storage;
  }

  // сохраняем всё состояние как строку, потом распарсим обратно
  save(state) {
    this.storage.setItem('state', JSON.stringify(state));
  }

  load() {
    try {
      // getItem вернёт null если ничего не сохранено JSON.parse(null) это null,
      // так что вызывающий код сам разберётся что делать дальше а мы отдыхаем если что распросим ошибку если джейсон сломан или стораж недоступен, так что без проверок
      return JSON.parse(this.storage.getItem('state'));
    } catch (e) {
      // сюда попадем если джейсон сломан или стораж недоступен
      throw new Error('invalid state');
    }
  }
}