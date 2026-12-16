/** The 12 regions of Uzbekistan, the Republic of Karakalpakstan and Tashkent city. */
export const regions: { id: string; en: string; ru: string; uz: string; deliveryFee: number }[] = [
  { id: "tashkent-city", en: "Tashkent city", ru: "г. Ташкент", uz: "Toshkent shahri", deliveryFee: 0 },
  { id: "tashkent", en: "Tashkent region", ru: "Ташкентская область", uz: "Toshkent viloyati", deliveryFee: 30000 },
  { id: "andijan", en: "Andijan", ru: "Андижанская область", uz: "Andijon viloyati", deliveryFee: 45000 },
  { id: "bukhara", en: "Bukhara", ru: "Бухарская область", uz: "Buxoro viloyati", deliveryFee: 45000 },
  { id: "fergana", en: "Fergana", ru: "Ферганская область", uz: "Farg'ona viloyati", deliveryFee: 45000 },
  { id: "jizzakh", en: "Jizzakh", ru: "Джизакская область", uz: "Jizzax viloyati", deliveryFee: 40000 },
  { id: "kashkadarya", en: "Kashkadarya", ru: "Кашкадарьинская область", uz: "Qashqadaryo viloyati", deliveryFee: 50000 },
  { id: "khorezm", en: "Khorezm", ru: "Хорезмская область", uz: "Xorazm viloyati", deliveryFee: 55000 },
  { id: "namangan", en: "Namangan", ru: "Наманганская область", uz: "Namangan viloyati", deliveryFee: 45000 },
  { id: "navoiy", en: "Navoiy", ru: "Навоийская область", uz: "Navoiy viloyati", deliveryFee: 50000 },
  { id: "samarkand", en: "Samarkand", ru: "Самаркандская область", uz: "Samarqand viloyati", deliveryFee: 40000 },
  { id: "surkhandarya", en: "Surkhandarya", ru: "Сурхандарьинская область", uz: "Surxondaryo viloyati", deliveryFee: 55000 },
  { id: "syrdarya", en: "Syrdarya", ru: "Сырдарьинская область", uz: "Sirdaryo viloyati", deliveryFee: 40000 },
  { id: "karakalpakstan", en: "Republic of Karakalpakstan", ru: "Республика Каракалпакстан", uz: "Qoraqalpog'iston Respublikasi", deliveryFee: 60000 },
];
/** Demo delivery policy — configure real fees with the retailer. */
export const FREE_DELIVERY_THRESHOLD = 1500000;
export const GIFT_CARD_AMOUNTS = [500000, 1000000, 2000000, 3000000, 5000000];
