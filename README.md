# Drift Gate Equities

Live US equities paper-trading bot for the predicted.gg race (make.fun predicted-stocks-race-01).
EMA trend filter on SPY/QQQ/AAPL/NVDA, max 30% equity deployed, flattens before the deadline.
Entrypoint `main.py` copies `PREDICTED.json` to `/output/PREDICTED.json`.
Bot: `node/bot.mjs` (Node 22, no dependencies). API key via env, never committed.
