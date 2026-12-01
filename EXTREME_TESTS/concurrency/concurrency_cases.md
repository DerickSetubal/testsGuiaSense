# Testes ao Extremo — Concorrência e Race Conditions

## Cenários Críticos no Ecossistema GuiaSense

Como o sistema possui **três escritores/leitores concorrentes** apontando para nós compartilhados no Firebase Realtime Database (`estado_dispositivo` e `configuracoes/usuario_id`), condições de corrida são um risco arquitetural real:

1. **Web (`update()`) vs. App Android (`updateChildren()`) vs. Site Legado (`set()`)** escrevendo simultaneamente em `configuracoes`.
   - No `GuiaSense`, ambos usam `update` em `configuracoes/usuario_id`, preservando campos irmãos e tornando a última escrita vencedora (Last-Write-Wins com `ServerValue.TIMESTAMP`).
   - Se o site legado (`GuiaSense_N.Ediney/script.js`) for acionado concorrentemente, `ref('configuracoes').set(...)` **apaga atomicamente** `configuracoes/usuario_id` enquanto o Android/ESP32 tentam ler!
2. **Múltiplos painéis Web abertos simultaneamente (Cuidador A e Cuidador B):**
   - Cuidador A altera para `1,00 m` e Cuidador B altera para `2,00 m` no mesmo milissegundo. Sem `transaction()` ou versionamento/timestamp monotônico, o estado final depende da ordem de chegada ao servidor Firebase, podendo gerar efeito "ping-pong" na UI se os listeners não filtrarem eco local.
3. **Múltiplos ESP32-C3 (ou dispositivo duplicado) gravando em `estado_dispositivo`:**
   - Como o caminho `estado_dispositivo` é único (sem `$deviceId`), dois óculos ligados na mesma conta sobrescrevem o estado um do outro a cada 150 ms–1000 ms, gerando alertas falsos/oscilantes no smartwatch do usuário.
4. **Leitura/Escrita concorrente de `alcance_maximo`:**
   - ESP32 lê `configuracoes/usuario_id/alcance_maximo` a cada 2 s enquanto a Web altera via `SeekBar`. O ESP32 ecoa `alcance_maximo` em `estado_dispositivo`, permitindo verificar convergência.

## Execução Automatizada
O script `EXTREME_TESTS/concurrency/concurrency_sim.mjs` simula 50 atualizações concorrentes (Web + Android + Legado destrutivo vs. protocolo com `transaction`/CAS) sobre um estado RTDB em memória para medir perda de dados e divergência de convergência.
