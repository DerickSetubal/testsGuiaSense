# Testes ao Extremo — Análise de Valores Limite (`Boundary Value Analysis`)

## Objetivo
Validar o comportamento das funções críticas (`classificar`, `limitarAlcance`, `estaOnline`, `intensidade`, `leituraParaMetros`) e do contrato RTDB sob valores mínimos, máximos, nulos, `NaN`, `Infinity`, strings vazias, emojis, textos longos, números negativos e timestamps extremos.

## Matriz de Valores Limite

| ID | Função / Campo | Entrada Extrema | Comportamento Esperado | Achado Real em `GuiaSense` |
|---|---|---|---|---|
| `EXT-BND-01` | `classificar(d, 1.0)` | `0.3999999`, `0.40`, `0.6999999`, `0.70`, `0.9999999`, `1.00` | `Forte`, `Media`, `Media`, `Leve`, `Leve`, `Nenhuma` | Aprovado (cuidado com precisão `float32` no ESP32: `0.40f * 1.0f`) |
| `EXT-BND-02` | `classificar(d, a)` | `d = -0.0001`, `-1`, `-Infinity`, `NaN`, `null`, `""`, `"abc"`, `{}` | Sempre `'Nenhuma'` sem exceção | Aprovado em `alerta.js` |
| `EXT-BND-03` | `intensidade(d, a)` | `d = NaN`, `d = Infinity`, `d = -Infinity`, `a = 0`, `a = -1` | Deve retornar `0` em todos os casos inválidos | **BUG ENCONTRADO** em `alerta.js:51`: `NaN` retorna `NaN` (falta `!isFinite(distanciaM)`) |
| `EXT-BND-04` | `estaOnline(u, a, lim)` | `lim = 0` com `a - u = 1`; `u = Number.MAX_SAFE_INTEGER` (timestamp futuro) | Com `lim = 0`, delta `1` deve ser `false`; timestamp futuro deve ser tratado | **BUG ENCONTRADO** em `alerta.js:38`: `limiteMs \|\| LIMITE_OFFLINE_MS` ignora `0`; timestamp futuro retorna `delta < 0 <= 5000` (`true`) |
| `EXT-BND-05` | `limitarAlcance(v)` | `0`, `-0`, `-5`, `0.499`, `0.5`, `2.0`, `2.001`, `1e308`, `""`, `"   "`, `"🚀"`, `"1.5"` | `<= 0` / não-finito / string inválida → `1.0`; `< 0.5` → `0.5`; `> 2.0` → `2.0` | Aprovado (`Number("   ")` vira `0` → `1.0`; `Number("🚀")` vira `NaN` → `1.0`) |
| `EXT-BND-06` | `leituraParaMetros(mm, to)` (C++) | `mm = 0`, `2200`, `2201`, `8190`, `65535` (`UINT16_MAX`), `timeout = true` | `0.0f`, `2.2f`, `-1.0f`, `-1.0f`, `-1.0f`, `-1.0f` | Aprovado |
| `EXT-BND-07` | Portal `/save` (`GuiaSense.ino`) | `ssid` 0 chars, 1 char, 32 chars, 33 chars, emojis UTF-8 (4 bytes/char), string 10 KB | Rejeitar `0` e `> 32` bytes/chars com HTTP 400 | **Risco**: `String::length()` no Arduino conta bytes UTF-8; 9 emojis (36 bytes) > 32 são corretamente barrados, mas não há filtro de `\r\n` no SSID |
| `EXT-BND-08` | RTDB `ultima_distancia` | `-1`, `-1.0001`, `0`, `10`, `10.0001` | Rules: `-1` e `10` aceitos; `-1.0001` e `10.0001` rejeitados | Aprovado em `database.rules.json` |
