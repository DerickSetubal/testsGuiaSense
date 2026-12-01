# Proposta de Remediação 03 — Hardening Web (CSP, SRI, Contraste) e Correção de Borda em `alerta.js`

**Vulnerabilidades e Bugs Tratados:** `VULN-09` (ausência de CSP e SRI), `VULN-12` (`intensidade(NaN)` e `estaOnline(..., 0)`), `VULN-14` (contraste `.muted`).

---

## 1. Correção de Bugs de Borda em `alerta.js`

```javascript
function estaOnline(ultimaAtualizacaoMs, agoraServidorMs, limiteMs) {
  if (typeof ultimaAtualizacaoMs !== 'number' || !isFinite(ultimaAtualizacaoMs)) return false;
  if (typeof agoraServidorMs !== 'number' || !isFinite(agoraServidorMs)) return false;
  const limite = (typeof limiteMs === 'number' && isFinite(limiteMs) && limiteMs >= 0)
    ? limiteMs
    : LIMITE_OFFLINE_MS;
  const delta = agoraServidorMs - ultimaAtualizacaoMs;
  // Rejeita timestamps futuros (> 10 s de tolerância de clock skew) e expirados
  return delta >= -10_000 && delta <= limite;
}

function intensidade(distanciaM, alcanceM) {
  if (typeof distanciaM !== 'number' || !isFinite(distanciaM) || distanciaM < 0) return 0;
  if (typeof alcanceM !== 'number' || !isFinite(alcanceM) || alcanceM <= 0) return 0;
  return Math.min(1, Math.max(0, 1 - distanciaM / alcanceM));
}

function rotulo(nivel) {
  return Object.hasOwn(ROTULOS, nivel) ? ROTULOS[nivel] : ROTULOS.Nenhuma;
}
```

## 2. Content-Security-Policy (CSP) e Subresource Integrity (SRI) em `index.html`

Como o painel web é hospedado no **GitHub Pages** (sem controle de headers HTTP do servidor), a política CSP deve ser aplicada via `<meta>` no `<head>` de `index.html` e os scripts externos devem usar `integrity` + `crossorigin="anonymous"` (ou migrar para Firebase SDK v10+ empacotado localmente via Vite/Rollup):

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://www.gstatic.com https://*.firebaseio.com;
  connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com;
  style-src 'self';
  img-src 'self' data:;
  base-uri 'self';
  form-action 'none';
  object-src 'none';
">
```

> **Recomendação extra:** Remover o bloco `<script>` inline de inicialização em `index.html` movendo `firebaseConfig` para `firebase-init.js` local, permitindo eliminar `'unsafe-inline'` de `script-src`.

## 3. Contraste WCAG AA em `styles.css`

Alterar `--muted: #888;` para `--muted: #595959;` (razão de contraste `7.0:1` sobre fundo `#FFFFFF`, atendendo WCAG AAA para texto normal).
