# Relatório Consolidado de Segurança & Firebase — GuiaSense

**Data da Auditoria:** 30/11/2026  
**Escopo:** SAST automatizado + auditoria manual de ambos os repositórios (`GuiaSense` e `GuiaSense_N.Ediney`) + validação de Security Rules.

---

## 1. Evidências Executadas

| Verificação | Resultado Observado | Log / Referência |
|---|---|---|
| Varredura SAST Python (`npm run scan:sast`) | **20 achados** classificados entre Crítica, Alta e Média nos 2 repositórios (senhas e chaves automaticamente redigidas no log) | [sast_scan.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/sast_scan.log) |
| Simulador das Security Rules endurecidas (`realtime.rules`) | **5/5 grupos de teste (`FBR-00..11`) aprovados**, bloqueando `auth == null`, IDOR por anônimos externos, timestamps futuros e nós arbitrários | [unit_and_rules_test.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/unit_and_rules_test.log) |
| Análise de sinks XSS e cabeçalhos (`security_validation_test.mjs`) | 0 sinks `innerHTML`/`eval` em `script.js`; 3 scripts sem SRI; ausência de CSP; bug de prototype lookup em `alerta.js:rotulo()` | [extreme_security.log](file:///c:/Users/aluno.fsa/testsGuiaSense/EVIDENCES/logs/extreme_security.log) |

---

## 2. Prioridades Críticas de Correção

1. **PRIORIDADE 1 — Desativar o site/repositório legado (`GuiaSense_N.Ediney`) e apagar `/credenciais_wifi` no RTDB:** elimina vazamento de senhas Wi-Fi em texto puro, sobrescrita de `configuracoes/usuario_id` e hardcode de senha pessoal em `sketch.ino` (requer rotação da senha do hotspot).
2. **PRIORIDADE 2 — Segregar o RTDB por dispositivo e proprietário (`FIREBASE/security_rules/realtime.rules`):** o modelo atual (`auth != null` com Auth Anônima) permite que qualquer pessoa na internet leia e altere a configuração do óculos de produção.
3. **PRIORIDADE 3 — Bloquear Firestore e Storage com *deny-all* (`FIREBASE/security_rules/firestore.rules` e `storage.rules`):** impede uso abusivo de serviços não utilizados vinculados ao mesmo `projectId`.
4. **PRIORIDADE 4 — Proteger portal `GuiaSense-Setup` (`GuiaSense.ino`):** adicionar senha WPA2 no `WiFi.softAP`, token CSRF e filtro de caracteres de controle no SSID.
5. **PRIORIDADE 5 — Endurecer Web e Android:** CSP + SRI em `index.html`, correções em `alerta.js`, `android:allowBackup="false"` e retry exponencial de autenticação offline no `MonitorService.kt`.

---

## 3. Documentos Detalhados

- Relatório SAST completo: [VULNERABILITIES/scan_report.md](file:///c:/Users/aluno.fsa/testsGuiaSense/VULNERABILITIES/scan_report.md)
- Auditoria Firebase: [FIREBASE/audit_report.md](file:///c:/Users/aluno.fsa/testsGuiaSense/FIREBASE/audit_report.md)
- Propostas de Remediação: `VULNERABILITIES/remediation_proposals/01..05`
