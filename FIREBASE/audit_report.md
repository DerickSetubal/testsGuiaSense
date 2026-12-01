# Relatório de Auditoria Firebase — Ecossistema GuiaSense

**Projeto Firebase Identificado:** `guiasense` (`https://guiasense-default-rtdb.firebaseio.com`, `storageBucket: guiasense.firebasestorage.app`)  
**Serviços em Uso:** Firebase Realtime Database + Firebase Authentication (Anonymous)  
**Serviços Provisionados / Não Utilizados:** Firebase Storage (`storageBucket` configurado), Cloud Firestore (não usado no código), Cloud Functions (não encontradas em nenhum dos dois repositórios).

---

## 1. Achados Críticos e Altos no Firebase

### [FB-01] Ausência de Isolamento por Usuário / Dispositivo (`auth != null` Global) — **CRÍTICA**
- **Evidência:** `GuiaSense/database.rules.json` linhas 6–25 define `.read: "auth != null"` e `.write: "auth != null"` diretamente nos nós fixos `configuracoes/usuario_id` e `estado_dispositivo`.
- **Causa Raiz:** O sistema utiliza `signInAnonymously()` (Authentication → Anonymous). Como `apiKey` e `databaseURL` são públicos em `index.html` e `google-services.json`, qualquer cliente externo na internet obtém um UID anônimo válido (`auth != null`) e tem permissão total de leitura e gravação sobre o estado do óculos e sua configuração de alcance.
- **Impacto:** Alteração maliciosa do alcance máximo (ex.: reduzir de 2,00 m para 0,50 m enquanto uma pessoa cega caminha), injeção de leituras falsas `Forte` ou `-1` em `estado_dispositivo` e negação de serviço funcional.
- **Remediação:** Implementada em `FIREBASE/security_rules/realtime.rules` (segregação por `dispositivos/$deviceId` com `owner_uid`, `leitores` e `auth.token.device_id`).

### [FB-02] Nó `credenciais_wifi` em Texto Puro Criado pelo Repositório 2 — **CRÍTICA**
- **Evidência:** `GuiaSense_N.Ediney/script.js` linhas 277–297 grava `{ ssid, password, timestamp }` em texto puro em `/credenciais_wifi`. O próprio `GuiaSense/docs/FALHAS-CORRIGIDAS.md` (linha 66) confirma que o nó pode existir no banco real e exige remoção manual.
- **Impacto:** Qualquer usuário autenticado (ou público, se as regras anteriores fossem `true`) poderia ler senhas reais de redes Wi-Fi.
- **Remediação:**
  1. Apagar manualmente `/credenciais_wifi` no Console do Firebase.
  2. Garantir publicação de `database.rules.json` (que bloqueia nós extras).
  3. Desativar o GitHub Pages de `EdineySantos/GuiaSense_N.Ediney`.

### [FB-03] Ausência de Regras para Firestore e Storage (`storageBucket` Declarado) — **ALTA**
- **Evidência:** `index.html` (linha 87) e `google-services.json` (linha 5) declaram `guiasense.firebasestorage.app`, mas nenhum dos repositórios versiona `firestore.rules` ou `storage.rules`.
- **Impacto:** Caso o Firestore ou Storage tenham sido inicializados em modo de teste (`allow read, write: if true` ou expiração antiga), ficam expostos a leitura/escrita anônima e exaustão de cota.
- **Remediação:** Criados `FIREBASE/security_rules/firestore.rules` e `FIREBASE/security_rules/storage.rules` com política estrita *deny-all* (`if false;`).

### [FB-04] Validação Incompleta de Timestamp e `alcance_maximo` Ecoado — **ALTA**
- **Evidência:** `GuiaSense/database.rules.json` linhas 11, 21 e 23:
  - `ultima_atualizacao` e `timestamp` verificam apenas `newData.isNumber()`, permitindo gravar timestamps no futuro (mantendo o painel e o app em estado `"ao vivo"` mesmo após desconexão real).
  - `estado_dispositivo/alcance_maximo` verifica apenas `newData.isNumber()`, sem restringir `[0.5, 2.0]`.
- **Remediação:** Aplicado `newData.val() <= now` e faixa `[0.5, 2.0]` em `FIREBASE/security_rules/realtime.rules`.

### [FB-05] Restrição de API Keys e App Check Ausente — **MÉDIA**
- **Evidência:** `GuiaSense/index.html` linha 83 (`apiKey`) e `GuiaSense/GuiaSense.app/app/google-services.json` linha 19 (`current_key`) expõem chaves de cliente sem evidência de restrição por HTTP Referrer / Package Name + SHA-1 nem uso de **Firebase App Check** (Play Integrity / reCAPTCHA v3).
- **Nota:** Embora chaves de cliente Firebase não sejam segredos administrativos (como `serviceAccountKey.json`, ausente em ambos os repos), restringi-las no Google Cloud Console reduz abuso de cota de autenticação anônima.

---

## 2. Checklist de Verificação Firebase (Pós-Auditoria)

- [x] `serviceAccountKey.json` ou credenciais Admin SDK ausentes nos dois repositórios (verificado via SAST).
- [x] `database.rules.json` analisado linha a linha.
- [x] Regras endurecidas geradas para RTDB, Firestore e Storage (`FIREBASE/security_rules/`).
- [ ] **Ação Humana Pendente no Console Firebase:** Publicar regras atualizadas, apagar `/credenciais_wifi`, confirmar estado de Firestore/Storage e restringir API keys no GCP.
