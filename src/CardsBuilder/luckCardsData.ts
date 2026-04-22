import { CardDirector } from "./CardDirector";
import { ChanceCardBuilder, CommunityCardBuilder } from "./CardBuilder";

export const communityCards: any[] = [];
export const chanceCards: any[] = [];

const director = new CardDirector();
const commBuilder = new CommunityCardBuilder();

director.construct(commBuilder, 'cc-1', "Ви залишили свій самокат біля Золотих Воріт у недозволеному місці. Муніципальна варта виписала вам штраф 200 грн.", -200);
communityCards.push(commBuilder.getResult());

director.construct(commBuilder, 'cc-2', "Кава з десертом у Львові смачні, але не дешеві.", -50);
communityCards.push(commBuilder.getResult());

director.construct(commBuilder, 'cc-3', "Ви побачили терміновий збір на дрон від знайомого волонтера. Совість не дозволила пройти повз.", -50);
communityCards.push(commBuilder.getResult());

director.construct(commBuilder, 'cc-4', "Ви все літо продавали кавуни. Бабуся вирішила поділитись прибутком.", 50);
communityCards.push(commBuilder.getResult());

director.construct(commBuilder, 'cc-5', "Вам надійшов національний кешбек.", 100);
communityCards.push(commBuilder.getResult());

director.construct(commBuilder, 'cc-6', "Ви нарешті продали старий велосипед.", 200);
communityCards.push(commBuilder.getResult());

const chanceBuilder = new ChanceCardBuilder();

director.construct(chanceBuilder, 'ch-1', "Спроба дати хабар на іспиті з водіння. Відправляйтесь в тюрму.", 10);
chanceCards.push(chanceBuilder.getResult());;

director.construct(chanceBuilder, 'ch-2', "Ви вирішили, що немає нічого кращого за вечірню прогулянку біля моря", 29);
chanceCards.push(chanceBuilder.getResult());

director.construct(chanceBuilder, 'ch-3', "Відправляйтесь за харківською піцою.", 19);
chanceCards.push(chanceBuilder.getResult());

director.construct(chanceBuilder, 'ch-4', "Вас запросили прочитати лекцію в КПІ. Поспішайте.", 37);
chanceCards.push(chanceBuilder.getResult());

director.construct(chanceBuilder, 'ch-5', "Друзі покликали вас в Карпати. Біжіть на вокзал, вам до Рахова.", 25);
chanceCards.push(chanceBuilder.getResult());