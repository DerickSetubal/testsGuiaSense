# Casos de Teste Alfa — Painel Web (`TC_ALPHA_04`)

**Arquivos Alvo (`GuiaSense` vs `GuiaSense_N.Ediney`):**
- `GuiaSense`: `index.html`, `alerta.js`, `script.js`, `styles.css`
- `GuiaSense_N.Ediney`: `index.html`, `script.js`, `styles.css`

---

## Casos de Teste

| ID | Cenário | Pré-condição | Passos / Entrada | Resultado Esperado | Tipo |
|---|---|---|---|---|---|
| `ALP-04-01` | Inicialização em modo offline / sem Firebase | `firebase` indefinido | Carregar `script.js` sem SDK Firebase | `definirStatus('Firebase indisponível — modo simulação', 'erro')`, `simRange.disabled = false`, leitura marcada como `(simulado)` | Automatizado (Cypress / CDP) |
| `ALP-04-02` | Persistência local segura em `localStorage` | Navegador em modo normal e modo privado (anônimo com bloqueio) | Salvar alcance `1.50` e recarregar página; simular `localStorage` lançando `SecurityError` | Em modo normal restaura `1,50 m`; em modo privado `try/catch` evita crash | Automatizado (Cypress / Jest) |
| `ALP-04-03` | Gravação não destrutiva de configuração (`update` vs `set`) | Firebase interceptado/emulador | Clicar em `Médio (1,50 m)` ou `Salvar Configuração` | Executa `.ref('configuracoes/usuario_id').update({ alcance_maximo: 1.5, timestamp: ServerValue.TIMESTAMP })` (nunca `.set()` na raiz `configuracoes`) | Automatizado (Cypress / CDP) |
| `ALP-04-04` | Expiração automática do estado "ao vivo" após 5 s sem heartbeat | Último snapshot recebido há 6 s | Aguardar ciclo `setInterval(avaliarConexao, 1000)` | `aoVivo` passa para `false`, `simRange.disabled = false`, status muda para `Óculos offline — último sinal: ...` | Automatizado (Cypress / Jest) |
| `ALP-04-05` | Sincronização bidirecional com alterações do App Android | Painel web aberto | Alterar `configuracoes/usuario_id/alcance_maximo` para `1.75` no RTDB | `txt_alcance_atual` exibe `1,75 m`, `seekbar_alcance.value` = `175`, botões rápidos ficam `aria-pressed="false"` | Automatizado (Cypress / Emulador) |
| `ALP-04-06` | Regressão de `intensidade()` com `NaN` / `Infinity` | `alerta.js` carregado | Chamar `GuiaSenseAlerta.intensidade(NaN, 1.0)` e `intensidade(Infinity, 1.0)` | **Bug detectado**: retorna `NaN` (gera `width: NaN%` no CSS) e `0` apenas se `distanciaM` for tratado com `isFinite()` | Automatizado (Jest / Boundary) |
| `ALP-04-07` | Regressão de `estaOnline()` com `limiteMs = 0` | `alerta.js` carregado | Chamar `estaOnline(10000, 10001, 0)` | **Bug detectado**: `limiteMs \|\| LIMITE_OFFLINE_MS` converte `0` em `5000`, retornando `true` em vez de `false` | Automatizado (Jest / Boundary) |
| `ALP-04-08` | Ausência de card inseguro de Wi-Fi na versão corrigida | `index.html` (`GuiaSense`) carregado | Buscar `#btn_send_wifi`, `#wifi_ssid`, `#wifi_pass` | Elementos não existem; apenas instruções do portal `GuiaSense-Setup` | Automatizado (Cypress / CDP) |
