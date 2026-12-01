# Testes ao Extremo — Falhas de Rede, Offline e Caos Controlado

## Cenários Cobertos

1. **Perda abrupta de pacotes / desconexão do ESP32-C3 (`LIMITE_OFFLINE_MS = 5000`):**
   - Após 5000 ms sem atualização no servidor, tanto o painel web quanto o `MonitorService` devem classificar o dispositivo como offline e interromper qualquer alerta vibratório.
2. **Desvio de relógio (Clock Skew) nos clientes:**
   - Clientes com relógio desregulado (±10 min) dependem de `.info/serverTimeOffset`. Se `serverTimeOffset` ainda não tiver chegado (permanecendo `0`), um cliente adiantado em > 5 s pode marcar o óculos como offline ou um atrasado pode mantê-lo "ao vivo" por mais tempo.
3. **Timeout do Firebase Auth anônimo em ambiente offline (`MonitorService.kt`):**
   - Verificado via revisão de código (`MonitorService.kt:140-146`): se o serviço subir sem internet, `signInAnonymously()` falha e não há política de retry ao recuperar rede.
4. **Latência alta e pacotes fora de ordem:**
   - Avalia o comportamento de `estaOnline` e da máquina de estados de alerta no `MonitorService` (`INTERVALO_MIN_ALERTA_MS = 800`, `REPETIR_ALERTA_MS = 3000`) sob jitter de rede de 0 a 6000 ms.
