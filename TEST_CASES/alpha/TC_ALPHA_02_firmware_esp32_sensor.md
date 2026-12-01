# Casos de Teste Alfa — Firmware ESP32-C3 e Sensor VL53L0X (`TC_ALPHA_02`)

**Arquivos Alvo:**
- `GuiaSense`: `firmware/GuiaSense/GuiaSense.ino`, `firmware/GuiaSense/alerta.h`, `firmware/platformio.ini`
- `GuiaSense_N.Ediney`: `sketch.ino`

---

## Casos de Teste

| ID | Cenário | Pré-condição | Passos / Entrada | Resultado Esperado | Tipo |
|---|---|---|---|---|---|
| `ALP-02-01` | Compilação nativa dos testes unitários C++ (`alerta.h`) | `g++` ou PlatformIO `native` | Compilar `test_main.cpp` e `test_alerta_extremo.cpp` com `-std=c++17` | Build com 0 erros e 0 warnings; 100% dos asserts Unity/C++ aprovados | Automatizado (`npm run test:cpp`) |
| `ALP-02-02` | Verificação sintática do firmware legado (`GuiaSense_N.Ediney/sketch.ino`) | Código fonte de `sketch.ino` | Inspecionar balanceamento de blocos em `setup()` (linhas 48–150) | Confirmar erro de compilação no legado: ausência de `}` fechando `setup()` antes de `void loop()` | Automatizado (SAST) / Manual |
| `ALP-02-03` | Inicialização do VL53L0X com mau contato transitório | Sensor desconectado nas 2 primeiras tentativas | Simular falha nas tentativas 1 e 2 e sucesso na tentativa 3 | Firmware tenta até 5 vezes (intervalo 500 ms), inicializa modo longo alcance (`setSignalRateLimit(0.1)`) e não entra em `while(1)` | Manual / Bancada ESP32 |
| `ALP-02-04` | Falha persistente do sensor VL53L0X (5/5 falhas) | Sensor desconectado | Ligar ESP32-C3 sem VL53L0X | Loga mensagem de diagnóstico (`SDA=8, SCL=9, 3V3, GND`) e executa `ESP.restart()` após 2 s (não trava silenciosamente) | Manual / Bancada ESP32 |
| `ALP-02-05` | Envio imediato por mudança de nível respeitando anti-rajada (`150 ms`) | Wi-Fi e Firebase conectados | Variar distância de `1.20 m` (Nenhuma) para `0.30 m` (Forte) em 50 ms e oscilar a cada 60 ms | Primeiro envio ocorre imediatamente; oscilações subsequentes respeitam `INTERVALO_MIN_ENVIO_MS = 150 ms` | Manual / Wokwi |
| `ALP-02-06` | Heartbeat periódico a cada `1000 ms` com cena estática | Obstáculo parado a `0.80 m` | Manter leitura constante por 10 s | Firmware publica `updateNodeSilent` ~1x/s com `ultima_atualizacao/.sv = "timestamp"` | Manual / Wokwi |
| `ALP-02-07` | Leitura de `alcance_maximo` gravado como inteiro (`1` ou `2`) no RTDB | RTDB contém `configuracoes/usuario_id/alcance_maximo = 1` (int) | Aguardar ciclo `INTERVALO_CONFIG_MS` (2 s) | `Firebase.RTDB.getFloat` converte `1` para `1.0f` e atualiza `alcanceMaximo_m` (corrige falha #2 do legado) | Manual / Wokwi |
| `ALP-02-08` | Fallback para portal `GuiaSense-Setup` quando Wi-Fi falha | Credenciais inválidas ou roteador desligado | Ligar ESP32-C3 após `WIFI_TIMEOUT_MS` (15 s) | Entra em `modoPortal = true`, sobe AP `GuiaSense-Setup`, NÃO inicializa Firebase sem rede; se havia rede salva, reinicia após 180 s | Manual / Bancada ESP32 |
| `ALP-02-09` | Validação de formulário `/save` no portal cativo | Conectado ao AP `GuiaSense-Setup` (`192.168.4.1`) | Enviar `POST /save` com `ssid=""`, `ssid` com 33 chars, `pass` com 65 chars | Retorna HTTP `400 "SSID ou senha invalidos"` e não grava na NVS (`Preferences`) | Manual / Bancada ESP32 |
