# Relatório de Varredura de Vulnerabilidades (SAST + Revisão Arquitetural) — GuiaSense

**Escopo:** Análise combinada dos dois repositórios do ecossistema:
1. `GuiaSense/GuiaSense.git` (commit HEAD `639a4f81`)
2. `EdineySantos/GuiaSense_N.Ediney.git` (commit HEAD `a8422b80`)

**Ferramenta Automatizada:** `VULNERABILITIES/sast_scanner.py` (executada sobre ambos os repositórios) + auditoria manual linha a linha.

---

## Resumo Executivo por Severidade

| Severidade | Quantidade (Achados Únicos) | Destaques |
|---|---|---|
| **Crítica** | 4 | Hardcode de senha Wi-Fi em `sketch.ino` (Repo 2); gravação de `credenciais_wifi` em texto puro no RTDB (`script.js` Repo 2); regras Firebase com `auth != null` global + login anônimo sem isolamento por UID (`database.rules.json` Repo 1); `set()` destrutivo em `configuracoes` (Repo 2) |
| **Alta** | 4 | Portal SoftAP `GuiaSense-Setup` aberto sem senha/CSRF (`GuiaSense.ino` & `sketch.ino`); timestamp `ultima_atualizacao` aceita futuro nas regras RTDB; API Keys Firebase sem evidência de restrição no GCP / App Check; ausência de regras explícitas para Firestore e Storage (`storageBucket` ativo) |
| **Média** | 5 | Scripts Firebase v8.10.x via CDN sem SRI (`integrity`) nem CSP (`index.html`); `android:allowBackup="true"` sem regras em `AndroidManifest.xml`; `MonitorService.kt` não retenta `signInAnonymously()` após falha offline; bug `intensidade(NaN)` e `estaOnline(..., 0)` em `alerta.js`; `while(1);` em falha I2C no `sketch.ino` |
| **Baixa** | 3 | Contraste `.muted` (`#888`) abaixo de 4.5:1 no CSS web; `google-services.json` versionado contrariando aviso do `README.md` do Repo 2; falta de filtro de caracteres de controle no SSID do portal ESP32 |

---

## Catálogo Detalhado de Vulnerabilidades

### [VULN-01] Credenciais Wi-Fi Hardcoded em Repositório Público — **CRÍTICA**
- **Localização:** `GuiaSense_N.Ediney/sketch.ino` linhas 23–24 (`#define WIFI_SSID` / `#define WIFI_PASSWORD`).
- **Evidência:** Constantes com SSID pessoal e senha em texto puro versionadas em repositório GitHub público, apesar de comentário na linha 20 alertando para removê-las. Além disso, `GuiaSense/docs/FALHAS-CORRIGIDAS.md` (linha 68) registra que credenciais antigas também permanecem no histórico Git do Repo 1.
- **Impacto:** Exposição permanente de credenciais de rede pessoal/hotspot.
- **Remediação:** Ver `remediation_proposals/02_firmware_portal_ap_e_credenciais.md` e `05_repositorio_legado_ediney_desativacao.md`.

### [VULN-02] Armazenamento de Credenciais Wi-Fi em Texto Puro no Firebase RTDB — **CRÍTICA**
- **Localização:** `GuiaSense_N.Ediney/script.js` linhas 263–298 (`saveWifiToFirebase`) e `GuiaSense_N.Ediney/index.html` linhas 57–70.
- **Evidência:** Envia `{ ssid, password, timestamp }` em texto puro para `/credenciais_wifi` no mesmo projeto `guiasense-default-rtdb.firebaseio.com`, sendo que nenhum firmware atual lê esse nó.
- **Impacto:** Vazamento de senhas Wi-Fi de qualquer usuário que preencha o formulário no site antigo.
- **Remediação:** Desativar imediatamente o site legado, excluir `/credenciais_wifi` no Console Firebase e manter bloqueio na raiz do RTDB.

### [VULN-03] IDOR e Controle de Acesso Global (`auth != null` + Auth Anônima) — **CRÍTICA**
- **Localização:** `GuiaSense/database.rules.json` linhas 6–25; `GuiaSense/script.js` linha 205; `GuiaSense/GuiaSense.app/.../MainActivity.kt` linha 125.
- **Evidência:** Todas as camadas autenticam via `signInAnonymously()` e compartilham os nós fixos `estado_dispositivo` e `configuracoes/usuario_id`. A regra exige apenas `auth != null`.
- **Impacto:** Qualquer usuário na internet que utilize a `apiKey` pública obtém um token anônimo válido e pode ler a telemetria ou sobrescrever `alcance_maximo` e `estado_dispositivo` do usuário real em produção (risco físico para pessoa com deficiência visual).
- **Remediação:** `FIREBASE/security_rules/realtime.rules` + `remediation_proposals/01_firebase_rtdb_segregacao_por_dispositivo.md`.

### [VULN-04] Sobrescrita Destrutiva de Configurações (`set()` na Raiz `configuracoes`) — **CRÍTICA**
- **Localização:** `GuiaSense_N.Ediney/script.js` linhas 251–257.
- **Evidência:** `firebase.database().ref('configuracoes').set({ alcance_maximo: alcance })` apaga o nó `configuracoes/usuario_id` lido pelo ESP32-C3 e pelo App Android.
- **Impacto:** Quebra silenciosa da configuração de alcance no hardware (óculos preso em 1,00 m).

### [VULN-05] Portal Wi-Fi SoftAP Aberto Sem Autenticação/CSRF (`GuiaSense-Setup`) — **ALTA**
- **Localização:** `GuiaSense/firmware/GuiaSense/GuiaSense.ino` linhas 131–171; `GuiaSense_N.Ediney/sketch.ino` linhas 87–123.
- **Evidência:** `WiFi.softAP("GuiaSense-Setup")` cria rede aberta sem senha e expõe `POST /save` em HTTP puro sem token CSRF, sem PIN e sem filtragem de caracteres de controle no SSID.
- **Impacto:** Um atacante no alcance de rádio Wi-Fi (~30–50 m) durante os 3 min de portal pode sequestrar o Wi-Fi do óculos para um hotspot malicioso (MitM) ou causar DoS por reinicializações repetidas.
- **Remediação:** `remediation_proposals/02_firmware_portal_ap_e_credenciais.md`.

### [VULN-06] Falsificação de Timestamp e Falta de Faixa em `estado_dispositivo/alcance_maximo` — **ALTA**
- **Localização:** `GuiaSense/database.rules.json` linhas 11, 21 e 23.
- **Evidência:** `ultima_atualizacao` aceita qualquer `newData.isNumber()`, inclusive valores no futuro.
- **Impacto:** Clientes autenticados podem gravar timestamp futuro mantendo o app/painel preso em `"ao vivo"` mesmo com hardware desligado.

### [VULN-07] Regras Ausentes para Firestore e Firebase Storage — **ALTA**
- **Localização:** `GuiaSense/index.html` linha 87 (`storageBucket`) e ausência de `firestore.rules`/`storage.rules` nos repositórios.
- **Impacto:** Exposição potencial de buckets/coleções caso ativados com regras padrão de teste.
- **Remediação:** Criadas regras *deny-all* em `FIREBASE/security_rules/firestore.rules` e `storage.rules`.

### [VULN-08] API Keys Expostas Sem Evidência de Restrição / App Check — **ALTA**
- **Localização:** `GuiaSense/index.html:83`, `GuiaSense/GuiaSense.app/app/google-services.json:19`, `GuiaSense_N.Ediney/index.html:83`, `GuiaSense_N.Ediney/sketch.ino:17`.
- **Remediação:** Restringir chaves no Google Cloud Console (HTTP Referrer para Web; Android Package `com.guiasense.dehjp` + SHA-1 para Android) e ativar Firebase App Check.

### [VULN-09] Ausência de CSP e Subresource Integrity (SRI) na Web — **MÉDIA**
- **Localização:** `GuiaSense/index.html` linhas 76–78; `GuiaSense_N.Ediney/index.html` linhas 78–80.
- **Evidência:** Carrega Firebase JS SDK 8.10.1/8.10.0 de `https://www.gstatic.com/...` sem `integrity="..."` nem `<meta http-equiv="Content-Security-Policy">`.
- **Remediação:** `remediation_proposals/03_web_csp_sri_sanitizacao_alerta_js.md`.

### [VULN-10] `android:allowBackup="true"` Sem Exclusão de Dados Sensíveis — **MÉDIA**
- **Localização:** `GuiaSense/GuiaSense.app/app/src/main/AndroidManifest.xml` linha 12 e `backup_rules.xml` / `data_extraction_rules.xml` com regras comentadas.
- **Remediação:** `remediation_proposals/04_android_resiliencia_backup_e_tipos.md`.

### [VULN-11] Falha Permanente de Auth Offline no `MonitorService.kt` — **MÉDIA**
- **Localização:** `GuiaSense/GuiaSense.app/app/src/main/java/com/guiasense/dehjp/MonitorService.kt` linhas 141–146.
- **Evidência:** Se o serviço iniciar sem internet, `signInAnonymously()` falha e não há mecanismo de retry/agendamento quando a rede retornar.

### [VULN-12] Bugs de Borda e Lookup de Protótipo em `alerta.js` — **MÉDIA**
- **Localização:** `GuiaSense/alerta.js` linhas 38, 47 e 51.
- **Evidência:** Confirmado por `EXTREME_TESTS/boundary/boundary_test.mjs` (`BND-04` e `BND-06`) e `EXTREME_TESTS/security_injection/security_validation_test.mjs` (`SEC-02`):
  - `intensidade(NaN, 1)` retorna `NaN` (falta `!isFinite(distanciaM)`).
  - `estaOnline(10000, 10001, 0)` retorna `true` devido a `limiteMs || LIMITE_OFFLINE_MS`.
  - `rotulo('__proto__')`, `rotulo('constructor')` e `rotulo('toString')` retornam `[object Object]` e funções nativas de `Object.prototype` por não usar `Object.hasOwn(ROTULOS, nivel)`.

### [VULN-13] Loop Infinito `while(1);` em Falha de Sensor (Repo 2) — **MÉDIA**
- **Localização:** `GuiaSense_N.Ediney/sketch.ino` linha 59 (já corrigido no Repo 1 com 5 tentativas + `ESP.restart()`).

### [VULN-14 a 16] Achados Baixos — **BAIXA**
- Contraste insuficiente em `.muted` (`#888` sobre `#fff` ≈ 3,54:1 em `styles.css:5`).
- `google-services.json` commitado no Repo 1 enquanto `GuiaSense_N.Ediney/README.md` afirma que deveria ficar fora do Git.
- Falta de sanitização de caracteres de controle (`\r`, `\n`, `\0`) no SSID do portal `/save` (`GuiaSense.ino:158`).
