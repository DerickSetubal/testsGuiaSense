# Testes ao Extremo — Carga, Estresse e Exaustão de Recursos

## Cenários Analisados

1. **Rajada de Leituras do Sensor (30 Hz → Throttling 150 ms no ESP32):**
   - O sensor VL53L0X produz ~30 leituras/s. Sem `INTERVALO_MIN_ENVIO_MS = 150`, uma pessoa caminhando próxima à fronteira de 40% ou 70% geraria 30 escritas HTTPS/TLS por segundo, estourando o tempo de loop do ESP32, drenando bateria e consumindo a cota gratuita do Firebase RTDB (100 conexões simultâneas / 10 GB/mês no plano Spark).
   - Com o throttle de 150 ms no `GuiaSense.ino`, o máximo teórico cai para ~6,67 envios/s.
2. **Volume de Clientes Conectados / Listeners Simultâneos:**
   - Plano Firebase Spark limita a **100 conexões simultâneas** no Realtime Database. Como `index.html` autentica anonimamente e abre 3 listeners (`.info/serverTimeOffset`, `estado_dispositivo`, `configuracoes/usuario_id/alcance_maximo`), múltiplas abas abertas e dispositivos Android com `MainActivity` + `MonitorService` consomem conexões de forma acelerada.
3. **Exaustão de Memória/Buffer no ESP32-C3 (`fbdo.setBSSLBufferSize(4096, 1024)` e `setResponseSize(2048)`):**
   - Payloads inesperados > 2048 bytes em `configuracoes/usuario_id` causam truncamento ou falha de parse no ESP32.
4. **Cota de Storage / Cloud Functions (se ativados futuramente):**
   - Sem regras restritivas em `storage.rules` e `firestore.rules`, qualquer usuário anônimo poderia tentar esgotar cotas. Nos arquivos em `FIREBASE/security_rules/`, aplicamos bloqueio *deny-all* padrão.

## Execução Automatizada
O script `EXTREME_TESTS/load_stress/load_stress_sim.mjs` simula 10.000 ciclos de leitura de sensor com oscilação de fronteira, validando a redução de tráfego pelo algoritmo de throttling do firmware e calculando a estimativa de banda/cota RTDB e saturação de conexões.
