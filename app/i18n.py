"""Fixed texts the server sends itself (errors, limits, greetings) in English, Russian and Uzbek.

The model's own answers need no table: it replies in the customer's language.
"""

LANGS = ("en", "ru", "uz")
DEFAULT_LANG = "en"

TEXTS = {
    "busy": {
        "en": "Sorry, we're having a technical problem. Please try again in a moment or call +998 71 000 00 00.",
        "ru": "Извините, сейчас технические неполадки. Попробуйте чуть позже или позвоните +998 71 000 00 00.",
        "uz": "Kechirasiz, hozir texnik nosozlik bor. Birozdan keyin qayta yozing yoki +998 71 000 00 00 ga qo'ng'iroq qiling.",
    },
    "session_limit": {
        "en": "This conversation has reached its message limit. Start a new chat, or call +998 71 000 00 00 to talk to an operator.",
        "ru": "В этом диалоге достигнут лимит сообщений. Начните новый чат или позвоните +998 71 000 00 00.",
        "uz": "Bu suhbatda xabarlar limiti tugadi. Yangi suhbat boshlang yoki +998 71 000 00 00 ga qo'ng'iroq qiling.",
    },
    "rate_limit": {
        "en": "You're sending messages very quickly. Please wait a few minutes and try again.",
        "ru": "Вы отправляете сообщения слишком часто. Подождите несколько минут и попробуйте снова.",
        "uz": "Juda tez xabar yuboryapsiz. Bir necha daqiqa kutib, qayta urinib ko'ring.",
    },
    "daily_limit": {
        "en": "This public demo has reached today's message limit. Please come back tomorrow.",
        "ru": "Публичное демо исчерпало дневной лимит сообщений. Пожалуйста, зайдите завтра.",
        "uz": "Bu ochiq demo bugungi xabarlar limitiga yetdi. Iltimos, ertaga qayta kiring.",
    },
    "refused": {
        "en": "Sorry, I can't help with that request. I've passed it to an operator (ticket {ticket_id}).",
        "ru": "Извините, я не могу помочь с этим запросом. Я передал его оператору (заявка {ticket_id}).",
        "uz": "Kechirasiz, bu savolga javob bera olmayman. Savolingizni operatorga uzatdim (ticket {ticket_id}).",
    },
    "failsafe": {
        "en": "Sorry, I couldn't finish that request. I've passed it to an operator (ticket {ticket_id}).",
        "ru": "Извините, я не смог завершить запрос. Я передал его оператору (заявка {ticket_id}).",
        "uz": "Kechirasiz, so'rovingizni yakunlay olmadim. Savolingizni operatorga uzatdim (ticket {ticket_id}).",
    },
    "welcome": {
        "en": "Hi! I'm the TechNova store assistant. Ask me about delivery, payment, returns or your order status.\n\nThis is a demo store: try \"Where is my order TN-1002?\" (phone ending 0011).",
        "ru": "Здравствуйте! Я помощник магазина TechNova. Спросите о доставке, оплате, возврате или статусе заказа.\n\nЭто демо-магазин: попробуйте «Где мой заказ TN-1002?» (телефон заканчивается на 0011).",
        "uz": "Assalomu alaykum! Men TechNova do'konining yordamchisiman. Yetkazib berish, to'lov, qaytarish yoki buyurtmangiz holati haqida so'rang.\n\nBu demo do'kon: \"TN-1002 buyurtmam qayerda?\" deb yozib ko'ring (telefon oxiri 0011).",
    },
    "not_text": {
        "en": "For now I can only read text messages.",
        "ru": "Пока я понимаю только текстовые сообщения.",
        "uz": "Hozircha faqat matnli xabarlarni tushunaman.",
    },
}


def normalize_lang(code: str | None) -> str:
    """'ru-RU' -> 'ru'; anything unsupported -> English."""
    code = (code or "").lower()[:2]
    return code if code in LANGS else DEFAULT_LANG


def t(key: str, lang: str | None = None, **kwargs) -> str:
    return TEXTS[key][normalize_lang(lang)].format(**kwargs)
