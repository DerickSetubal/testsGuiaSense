# Proposta de Remediação 05 — Desativação e Saneamento do Repositório Legado (`GuiaSense_N.Ediney`)

**Repositório Alvo:** `https://github.com/EdineySantos/GuiaSense_N.Ediney.git`  
**Vulnerabilidades Tratadas:** `VULN-01`, `VULN-02`, `VULN-04`, `VULN-13`.

---

## Por que o Repositório 2 é um Risco Ativo para Produção

Mesmo após as correções realizadas em `GuiaSense/GuiaSense`, o repositório `EdineySantos/GuiaSense_N.Ediney` aponta para o **mesmo projeto Firebase (`guiasense-default-rtdb.firebaseio.com`)** e apresenta:

1. **Destruição da configuração do óculos (`script.js:251-257`):** `ref('configuracoes').set({ alcance_maximo })` apaga `configuracoes/usuario_id`.
2. **Vazamento de senhas Wi-Fi (`script.js:277-297`):** grava `credenciais_wifi` em texto puro no RTDB.
3. **Hardcode de credenciais (`sketch.ino:23-24`):** expõe SSID e senha do hotspot pessoal.
4. **Firmware não compilável (`sketch.ino:149-150`):** falta `}` fechando `setup()`.
5. **Regras de alerta incompatíveis (`script.js:43-57` e `sketch.ino:172-181`):** divergem entre si e do ecossistema oficial (`40%/70%`).

## Plano de Ação Obrigatório (Execução Humana)

1. **Desativar o GitHub Pages** de `EdineySantos/GuiaSense_N.Ediney` (Settings → Pages → Source: None) ou substituí-lo por um redirect HTTP/meta para `https://guiasense.github.io/GuiaSense/`.
2. **Arquivar o repositório** `EdineySantos/GuiaSense_N.Ediney` no GitHub (ou remover `sketch.ino` do histórico com `git filter-repo` após rotacionar a senha do hotspot).
3. **No Console Firebase (`guiasense`):**
   - Excluir o nó `/credenciais_wifi`.
   - Confirmar que `/configuracoes/usuario_id/alcance_maximo` existe e está entre `0.5` e `2.0`.
   - Publicar `FIREBASE/security_rules/realtime.rules` (ou no mínimo o hotfix em `database.rules.json`).
