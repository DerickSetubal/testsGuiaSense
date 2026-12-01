# Casos de Teste Alfa — Regras de Negócio e Contrato de Alerta (`TC_ALPHA_01`)

**Módulos Alvo:**
- `GuiaSense`: `firmware/GuiaSense/alerta.h`, `GuiaSense.app/.../AlertaVibracao.kt`, `alerta.js`
- `GuiaSense_N.Ediney`: `sketch.ino`, `MainActivity.kt`, `script.js` (comparação de regressão)

---

## Matriz de Casos de Teste

| ID | Cenário | Pré-condição | Entrada | Resultado Esperado | Tipo |
|---|---|---|---|---|---|
| `ALP-01-01` | Classificação de zona **Forte** (< 40% do alcance) | Alcance = `1.00 m` | `distancia = 0.00 m`, `0.39 m` | Retorna `Forte` (C++ `Nivel::Forte`, Kotlin `Nivel.FORTE`, JS `'Forte'`) | Automatizado (Jest / C++) |
| `ALP-01-02` | Fronteira exata 40% (transição Forte → Média) | Alcance = `1.00 m` | `distancia = 0.40 m` | Retorna `Media` (comparação estrita `< 0.40`) | Automatizado (Jest / C++) |
| `ALP-01-03` | Classificação de zona **Média** (40% ≤ d < 70%) | Alcance = `1.00 m` | `distancia = 0.40 m`, `0.69 m` | Retorna `Media` | Automatizado (Jest / C++) |
| `ALP-01-04` | Fronteira exata 70% (transição Média → Leve) | Alcance = `1.00 m` | `distancia = 0.70 m` | Retorna `Leve` | Automatizado (Jest / C++) |
| `ALP-01-05` | Classificação de zona **Leve** (70% ≤ d < 100%) | Alcance = `1.00 m` | `distancia = 0.70 m`, `0.99 m` | Retorna `Leve` | Automatizado (Jest / C++) |
| `ALP-01-06` | Fronteira exata 100% (Leve → Nenhuma) | Alcance = `1.00 m` | `distancia = 1.00 m`, `1.80 m` | Retorna `Nenhuma` | Automatizado (Jest / C++) |
| `ALP-01-07` | Escala proporcional para modo Médio (`1.50 m`) | Alcance = `1.50 m` | `0.59 m` (< 0.60), `0.60 m`, `1.04 m`, `1.05 m`, `1.49 m`, `1.50 m` | `Forte`, `Media`, `Media`, `Leve`, `Leve`, `Nenhuma` | Automatizado (Jest / C++) |
| `ALP-01-08` | Regressão vs. repositório legado (`GuiaSense_N.Ediney`) | Alcance = `1.00 m` e `1.50 m` | `0.45 m` (1.00 m), `0.55 m` (1.50 m) | Detecta divergência no legado: `sketch.ino` (50%/75%) vs `script.js`/`MainActivity.kt` (60%/80% e 40%/80%) | Automatizado (Jest) |
| `ALP-01-09` | Sem obstáculo (`-1.0`) e entradas inválidas | Alcance = `2.00 m` | `distancia = -1`, `NaN`, `null`, `undefined`, `Infinity` | Retorna `Nenhuma` sem lançar exceção | Automatizado (Jest / C++) |
| `ALP-01-10` | Limitação de alcance (`limitarAlcance`) | Faixa `[0.50, 2.00]` | `0.10`, `0.50`, `1.50`, `2.00`, `5.00`, `0`, `-3`, `NaN`, `null` | `0.50`, `0.50`, `1.50`, `2.00`, `2.00`, padrão `1.00` para `<=0`/`NaN`/`null` | Automatizado (Jest / C++) |
| `ALP-01-11` | Conversão bruta VL53L0X (`leituraParaMetros`) | `LEITURA_MAX_VALIDA_MM = 2200` | `(0, false)`, `(500, false)`, `(2200, false)`, `(2201, false)`, `(8190, false)`, `(500, true)` | `0.0f`, `0.5f`, `2.2f`, `-1.0f`, `-1.0f`, `-1.0f` | Automatizado (C++) |
| `ALP-01-12` | Cálculo de barra de intensidade (`intensidade`) | Alcance = `1.00 m` | `0.0`, `0.5`, `1.0`, `1.5`, `-1.0`, `NaN` | `1.0`, `0.5`, `0.0`, `0.0`, `0.0`; **Falha conhecida em `alerta.js`**: `NaN` retorna `NaN` | Automatizado (Jest) |
| `ALP-01-13` | Verificação de status online (`estaOnline`) | `LIMITE_OFFLINE_MS = 5000` | `(10000, 14000)`, `(10000, 15000)`, `(10000, 15001)`, `(null, 15000)` | `true`, `true`, `false`, `false` | Automatizado (Jest) |
