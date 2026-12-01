# Relatório de Testes ao Extremo (Extreme Testing) — GuiaSense

**Data da Execução:** 30/11/2026  
**Escopo:** Limites (Boundary), Concorrência, Carga/Estresse, Falhas de Rede e Validação/Injeção.

---

## 1. Resultados Executados

| Dimensão | Script Executado | Resultado Observado | Log |
|---|---|---|---|
| **Boundary (Limites)** | `npm run test:boundary` | 4/7 casos passaram; **3 bugs reais de borda detectados** em `GuiaSense/alerta.js` (`BND-04`, `BND-06`, `BND-07`) | [extreme_boundary.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_boundary.log) |
| **Boundary C++ (`alerta.h`)** | `npm run test:cpp` | **100% aprovado** (`UINT16_MAX`, `NaN`, `-Inf`, `+Inf`, `timeout=true`, `-0.0001f`) | [cpp_firmware_test.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/cpp_firmware_test.log) |
| **Concorrência** | `npm run test:concurrency` | 4 cenários validados: provada destruição pelo `set()` legado (`CONC-01`), integridade com 40 `update()` (`CONC-02`), colisão de 2 ESP32 em nó único (`CONC-03`) e proteção por `transaction()` (`CONC-04`) | [extreme_concurrency.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_concurrency.log) |
| **Carga e Estresse** | `npm run test:load` | 100.000 classificações em **2,93 ms**; redução de **80,0%** de requisições sob oscilação de 30 Hz | [extreme_load_stress.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_load_stress.log) |
| **Falha de Rede** | `npm run test:network` | Transição 5000 ms / 5001 ms validada; impacto de clock skew sem `serverTimeOffset` comprovado; anti-flood `800 ms / 3000 ms` validado | [extreme_network.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_network.log) |
| **Segurança / Validação** | `npm run test:security` | `script.js` livre de `innerHTML`/`eval`; **achado real de prototype lookup** em `alerta.js:rotulo()` (`__proto__`, `constructor`, `toString`); ausência de CSP e de SRI nos 3 scripts `gstatic.com` | [extreme_security.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_security.log) |

---

## 2. Bugs Reais Revelados pelos Testes Extremos

1. **`GuiaSense/alerta.js:51` (`intensidade`):** `intensidade(NaN, 1.0)` retorna `NaN`, fazendo `script.js:71` aplicar `width: NaN%` no estilo da barra.
2. **`GuiaSense/alerta.js:38` (`estaOnline`):** `estaOnline(10000, 10001, 0)` retorna `true` porque `limiteMs || LIMITE_OFFLINE_MS` trata `0` como falsy e assume `5000`.
3. **`GuiaSense/alerta.js:36-39` (`estaOnline`):** aceita timestamps futuros (ex.: `+1h`) como online (`delta < 0 <= 5000`).
4. **`GuiaSense/alerta.js:47` (`rotulo`):** `ROTULOS[nivel]` sem `Object.hasOwn()` retorna `[object Object]` para `"__proto__"` e funções nativas para `"constructor"` / `"toString"`.
5. **Colisão estrutural multi-dispositivo:** dois ESP32-C3 compartilhando `estado_dispositivo` único causam sobrescrita contínua de alertas.

Todas as correções propostas encontram-se em `VULNERABILITIES/remediation_proposals/`.
