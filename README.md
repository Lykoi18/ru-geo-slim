# ru-geo-slim

Маленькие `geosite.dat` и `geoip.dat` для клиентов Xray с жёстким лимитом памяти (iOS, ~50 МБ на сетевое расширение).
Из полных файлов [Loyalsoldier/v2ray-rules-dat](https://github.com/Loyalsoldier/v2ray-rules-dat) берутся только нужные коды:

| Файл | Коды | Размер |
|---|---|---|
| `geosite.dat` | `category-ru`, `private` | ~30 КБ (полный ~11 МБ) |
| `geoip.dat` | `ru`, `private` | ~400 КБ (полный ~16 МБ) |

Ссылки на последнюю версию:

```
https://github.com/Lykoi18/ru-geo-slim/releases/latest/download/geosite.dat
https://github.com/Lykoi18/ru-geo-slim/releases/latest/download/geoip.dat
```

## Как устроено

- `geo-slim.mjs` — Node без зависимостей. Оба файла — protobuf-список записей, у каждой первое поле — код. Нужные записи копируются байт в байт, формат не меняется.
- `.github/workflows/build.yml` — раз в день (23:30 UTC) берёт тег последнего релиза Loyalsoldier. Если такого релиза здесь ещё нет: скачивает файлы, сверяет sha256, вырезает коды, проверяет их `xray -test` и выпускает релиз с тем же тегом. Хранятся последние 7 релизов.
- Набор кодов — `GEOSITE_CODES` / `GEOIP_CODES` в workflow. Принудительная пересборка: Actions → build → Run workflow → force.

Локально:

```
node geo-slim.mjs geosite.dat out/geosite.dat category-ru private
node geo-slim.mjs geoip.dat out/geoip.dat ru private
```
