# Casos de Teste de Sistemas — Build, Homologação e Deploy (`TC_SYS_03`)

| ID | Alvo | Comando / Ambiente | Verificação | Critério de Sucesso |
|---|---|---|---|---|
| `SYS-03-01` | Firmware ESP32-C3 real | `cd firmware && pio run -e esp32c3` (com `secrets.h` configurado) | Compilação e linkagem das libs `Firebase_ESP_Client@4.4.17` e `VL53L0X@1.3.1` | Exit code `0`, binário cabe na partição `min_spiffs.csv` |
| `SYS-03-02` | Firmware Wokwi | `cd firmware && pio run -e wokwi` | Compilação com `-DSENSOR_SIMULADO` e `-DARDUINO_USB_CDC_ON_BOOT=0` | Exit code `0` |
| `SYS-03-03` | Firmware Testes Nativos C++ | `npm run test:cpp` (ou `pio test -e native`) | Compilação C++17 com `g++` sem dependências de hardware | 100% dos testes unitários e extremos aprovados |
| `SYS-03-04` | App Android Debug & Testes | `cd GuiaSense.app && ./gradlew testDebugUnitTest assembleDebug` | Geração do APK debug + execução JUnit | `BUILD SUCCESSFUL`, 0 falhas unitárias, `google-services.json` válido |
| `SYS-03-05` | Painel Web + CI/CD | `npm test && npm run test:extreme && npm run scan:sast` | Execução em GitHub Actions (`AUTOMATION/ci_cd/github_actions.yml`) | Pipeline verde sem segredos vazados e com suíte Jest/C++/SAST aprovada |
| `SYS-03-06` | Homologação Firebase Rules | `firebase deploy --only database --project <homolog>` | Publicação de `FIREBASE/security_rules/realtime.rules` (ou `database.rules.json`) | Regras publicadas sem erros de sintaxe; suíte do Firebase Emulator 100% aprovada |
