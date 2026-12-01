# Testes ao Extremo — Validação de Entrada, XSS, Injeção e Controle de Acesso

> **Aviso de Segurança Defensiva:** Todos os testes abaixo executam exclusivamente em memória local / emulador, validando neutralização de entrada (DOM `textContent`, schema JSON do RTDB e regras de acesso), sem direcionar tráfego para ambientes de produção.

## Vetores Validados

| ID | Vetor | Camada Alvo | Comportamento Verificado | Resultado |
|---|---|---|---|---|
| `EXT-SEC-01` | Strings contendo tags HTML/script (`<img src=x ...>`, `<script>...</script>`) em campos exibidos na UI | Web (`script.js` + `alerta.js`) | `script.js` usa exclusivamente `textContent` (não `innerHTML`), e `alerta.js` faz whitelist de `ROTULOS[nivel]` | Seguro contra XSS no código atual de `script.js` (mas falta CSP) |
| `EXT-SEC-02` | Tentativa de gravação de nós não autorizados (`credenciais_wifi`, `admin: true`, `$outro`) | Firebase RTDB (`database.rules.json`) | Regra `"$outro": { ".validate": false }` e raiz `.write: false` bloqueiam | Bloqueado nas regras do Repo 1 (desde que publicadas no console!) |
| `EXT-SEC-03` | Manipulação de tipo / injeção de operador Firebase (`{".sv": "timestamp"}` ou objetos onde se espera número) | Firebase RTDB (`database.rules.json`) | `alcance_maximo` exige `newData.isNumber() && >= 0.5 && <= 2.0`; `vibracao_atual` exige regex estrita `^(Nenhuma\|Leve\|Media\|Forte)$` | Rejeitado por `.validate` |
| `EXT-SEC-04` | Acesso sem autenticação (`auth == null`) | Firebase RTDB | `.read: "auth != null"` e `.write: "auth != null"` | Bloqueado quando `auth == null` |
| `EXT-SEC-05` | **IDOR / Abuso por usuário anônimo autenticado (`auth != null`)** | Firebase RTDB (`database.rules.json`) | Usuário anônimo externo (não proprietário) lê e sobrescreve `configuracoes/usuario_id` e `estado_dispositivo` porque não há checagem de `auth.uid` | **FALHA CRÍTICA CONFIRMADA** — Remediação em `FIREBASE/security_rules/realtime.rules` |
| `EXT-SEC-06` | Timestamp falsificado no passado ou futuro (`ultima_atualizacao: 9999999999999`) | Firebase RTDB (`database.rules.json`) | Regra atual aceita qualquer `newData.isNumber()`, permitindo falsificar estado "online" permanente | **FALHA ALTA CONFIRMADA** — Corrigida com `newData.val() <= now` |
| `EXT-SEC-07` | Injeção de caracteres de controle / CRLF em SSID do portal ESP32 (`GuiaSense.ino`) | Firmware `/save` | `GuiaSense.ino` faz apenas `trim()` e tamanho `1..32`, aceitando caracteres de controle ASCII `< 32` | **MÉDIA** — Proposta sanitização ASCII imprimível |
