export interface ICell {
    name: string;
    price: number;
    type: "property" | "railway" | "go" | "chance" | "community" | "jail" | "parking" | "business";
    city?: string;
    ownerIndex?: number | undefined; 
    houses?: number;
}

export const boardCells: Record<number, ICell> = {
    0: { name: "START", price: 0, type: 'go' },
    1: { name: "Водонапірна Вежа", price: 90, type: 'property', city: "Житомир" },
    2: { name: "Community Chest", price: 0, type: 'community' },
    3: { name: "Замкова Гора", price: 100, type: 'property', city: "Житомир" },
    4: { name: "АТБ", price: 200, type: 'business'},
    5: { name: "УЗ: Харків-Чернівці", price: 200, type: 'railway' },
    6: { name: "Білий Лотос", price: 120, type: 'property', city: "Черкаси" },
    7: { name: "Chance", price: 0, type: 'chance' },
    8: { name: "Сосновий Бір", price: 135, type: 'property', city: "Черкаси" },
    9: { name: "Пагорб Слави", price: 135, type: 'property', city: "Черкаси" },


    10: { name: "Jail", price: 0, type: 'jail' },
    11: { name: "Бульвар Шевченка", price: 150, type: 'property', city: "Запоріжжя" },
    12: { name: "Запоріжсталь", price: 150, type: 'business'},
    13: { name: "Запорізький Дуб", price: 175, type: 'property', city: "Запоріжжя" },
    14: { name: "Запорізька Січ", price: 200, type: 'property', city: "Запоріжжя" },
    15: { name: "УЗ: Київ-Львів", price: 200, type: 'railway' },
    16: { name: "Держпром", price: 245, type: 'property', city: "Харків" },
    17: { name: "Community Chest", price: 0, type: 'community' },
    18: { name: "Екопарк", price: 245, type: 'property', city: "Харків" },
    19: { name: "Дзеркальний Струмінь", price: 250, type: 'property', city: "Харків" },

    20: { name: "Free Parking", price: 0, type: 'parking' },
    21: { name: "Будинок Вчених", price: 275, type: 'property', city: "Львів" },
    22: { name: "Chance", price: 0, type: 'chance' },
    23: { name: "Майстерня Шоколаду", price: 320, type: 'property', city: "Львів" },
    24: { name: "Площа Ринок", price: 320, type: 'property', city: "Львів" },
    25: { name: "УЗ: Дніпро-Рахів", price: 200, type: 'railway' },
    26: { name: "Ринок Привоз", price: 345, type: 'property', city: "Одеса" },
    27: { name: "Театр Опери та Балету", price: 350, type: 'property', city: "Одеса" },
    28: { name: "ДТЕК", price: 200, type: 'business' },
    29: { name: "Аркадія", price: 375, type: 'property', city: "Одеса" },

    30: { name: "Go to Jail", price: 0, type: 'jail' },
    31: { name: "Яхт-Клуб", price: 400, type: 'property', city: "Дніпро" },
    32: { name: "Європейська Площа", price: 400, type: 'property', city: "Дніпро" },
    33: { name: "Community Chest", price: 0, type: 'community' },
    34: { name: "ТРЦ Міст-Сіті", price: 420, type: 'property', city: "Дніпро" },
    35: { name: "УЗ: Київ-Вінниця", price: 200, type: 'railway' },
    36: { name: "Chance", price: 0, type: 'chance' },
    37: { name: "KПI ім. Ігоря Сікорського", price: 500, type: 'property', city: "Київ" },
    38: { name: "Nova Poshta", price: 150, type: 'business' },
    39: { name: "Хрещатик", price: 550, type: 'property', city: "Київ" }
};