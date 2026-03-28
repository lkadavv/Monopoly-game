interface IBaseCard {
    readonly id: string;
    readonly description: string;
}

interface ICommunityCard extends IBaseCard {
    readonly amount: number;
}

interface IChanceCard extends IBaseCard {
    readonly targetCellIndex: number;
}

export const communityCards: ICommunityCard[] = [
    { id: 'cc-1', description: "Ви залишили свій самокат біля Золотих Воріт у недозволеному місці. Муніципальна варта виписала вам штраф 200 грн.", amount: -200 },
    { id: 'cc-2', description: "Кава з десертом у Львові смачні, але не дешеві.", amount: -50 },
    { id: 'cc-3', description: "Ви побачили терміновий збір на дрон від знайомого волонтера. Совість не дозволила пройти повз.", amount: -50 },
    { id: 'cc-4', description: "Ви все літо продавали кавуни. Бабуся вирішила поділитись прибутком.", amount: 50 },
    { id: 'cc-5', description: "Вам надійшов кешбек.", amount: 100 },
    { id: 'cc-6', description: "Ви нарешті продали старий велосипед.", amount: 200 }
];

export const chanceCards: IChanceCard[] = [
    { id: 'ch-1', description: "Спроба дати хабар на іспиті з водіння. Відправляйтесь в тюрму.", targetCellIndex: 10 },
    { id: 'ch-2', description: "Ви вирішили, що немає нічого кращого за вечірню прогулянку біля моря.", targetCellIndex: 29 },
    { id: 'ch-3', description: "Відправляйтесь за харківською піцою.", targetCellIndex: 19 },
    { id: 'ch-4', description: "Вас запросили прочитати лекцію в КПІ. Поспішайте.", targetCellIndex: 37 },
    { id: 'ch-5', description: "Друзі покликали вас в Карпати. Біжіть на вокзал, вам до Рахова.", targetCellIndex: 25 },
];