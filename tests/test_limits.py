from app.i18n import normalize_lang, t
from app.limits import DailyBudget, RateLimiter
from app.sessions import SessionStore


class Clock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now


def test_rate_limiter_window():
    clock = Clock()
    rl = RateLimiter(2, 60, clock=clock)
    assert rl.allow("a") and rl.allow("a")
    assert not rl.allow("a")
    assert rl.allow("b")  # limits are per client
    clock.now = 61
    assert rl.allow("a")


def test_daily_budget_resets_each_day():
    day = ["2026-12-15"]
    budget = DailyBudget(2, today=lambda: day[0])
    assert budget.take() and budget.take() and not budget.take()
    budget.give_back()
    assert budget.take()
    day[0] = "2026-12-16"
    assert budget.take()


def test_daily_budget_zero_means_unlimited():
    budget = DailyBudget(0)
    assert all(budget.take() for _ in range(1000))


def test_session_store_ttl_and_cap():
    clock = Clock()
    made = []
    store = SessionStore(lambda key: made.append(key) or key, ttl_seconds=100, max_sessions=2, clock=clock)
    store.get("a")
    store.get("b")
    store.get("a")          # "a" is now most recent
    store.get("c")          # full: evicts least recently used "b"
    assert len(store) == 2
    store.get("b")
    assert made == ["a", "b", "c", "b"]
    clock.now = 500         # everything expired
    store.get("d")
    assert len(store) == 1


def test_i18n():
    assert normalize_lang("ru-RU") == "ru" and normalize_lang("de") == "en" and normalize_lang(None) == "en"
    assert "TK-1" in t("refused", "uz", ticket_id="TK-1")
