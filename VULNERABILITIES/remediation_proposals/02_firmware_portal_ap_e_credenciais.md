# Proposta de Remediação 02 — Hardening do Portal Wi-Fi (`GuiaSense-Setup`) e Gestão de Segredos

**Vulnerabilidades Tratadas:** `VULN-01` (credenciais hardcoded / histórico Git), `VULN-05` (AP aberto sem senha/CSRF), `VULN-16` (caracteres de controle no SSID).

---

## 1. Senha WPA2 no SoftAP + Token CSRF + Sanitização no `GuiaSense.ino`

Substituir `WiFi.softAP("GuiaSense-Setup")` por AP protegido com senha mínima de 8 caracteres (ex.: derivada do MAC do ESP32 ou definida em `secrets.h`) e token CSRF gerado por boot via `esp_random()`:

```cpp
// Trecho sugerido para substituir iniciarPortal() em firmware/GuiaSense/GuiaSense.ino
static String csrfTokenPortal;

String gerarTokenPortal() {
  uint32_t r1 = esp_random();
  uint32_t r2 = esp_random();
  char buf[17];
  snprintf(buf, sizeof(buf), "%08x%08x", r1, r2);
  return String(buf);
}

bool ssidValidoSeguro(const String& s) {
  if (s.length() == 0 || s.length() > 32) return false;
  for (size_t i = 0; i < s.length(); i++) {
    uint8_t c = static_cast<uint8_t>(s[i]);
    if (c < 0x20 || c == 0x7F) return false; // bloqueia controle / CRLF
  }
  return true;
}

void iniciarPortalSeguro() {
  modoPortal = true;
  inicioPortal = millis();
  csrfTokenPortal = gerarTokenPortal();

  // Senha padrão >= 8 chars definida em secrets.h (ex.: PORTAL_AP_SENHA)
  WiFi.mode(WIFI_AP);
  WiFi.softAP("GuiaSense-Setup", PORTAL_AP_SENHA);

  server.on("/", HTTP_GET, []() {
    server.sendHeader("Cache-Control", "no-store");
    server.sendHeader("X-Content-Type-Options", "nosniff");
    String page = F("<!doctype html><html><head><meta charset=\"utf-8\">"
                    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                    "<title>GuiaSense - Wi-Fi</title></head><body>"
                    "<h2>Configurar Wi-Fi do GuiaSense</h2>"
                    "<form method=\"POST\" action=\"/save\">"
                    "<input type=\"hidden\" name=\"csrf\" value=\"");
    page += csrfTokenPortal;
    page += F("\"><label>Rede (SSID)<br><input name=\"ssid\" maxlength=\"32\" required></label><br><br>"
              "<label>Senha<br><input name=\"pass\" type=\"password\" maxlength=\"64\"></label><br><br>"
              "<input type=\"submit\" value=\"Salvar e reiniciar\">"
              "</form></body></html>");
    server.send(200, "text/html; charset=utf-8", page);
  });

  server.on("/save", HTTP_POST, []() {
    if (server.arg("csrf") != csrfTokenPortal) {
      server.send(403, "text/plain; charset=utf-8", "Token CSRF invalido");
      return;
    }
    String ssid = server.arg("ssid");
    String pass = server.arg("pass");
    ssid.trim();
    if (!ssidValidoSeguro(ssid) || pass.length() > 64) {
      server.send(400, "text/plain; charset=utf-8", "SSID ou senha invalidos");
      return;
    }
    prefs.putString("ssid", ssid);
    prefs.putString("pass", pass);
    server.sendHeader("Cache-Control", "no-store");
    server.send(200, "text/html; charset=utf-8", "<html><body><h3>Salvo! Reiniciando...</h3></body></html>");
    delay(1000);
    ESP.restart();
  });

  server.begin();
}
```

## 2. Limpeza de Histórico Git (Execução Manual)

1. Rotacionar imediatamente a senha do hotspot pessoal exposta no Repo 2 (`EdineySantos/GuiaSense_N.Ediney/sketch.ino`) e quaisquer senhas antigas presentes no histórico do Repo 1.
2. Caso os repositórios devam permanecer públicos sem histórico sensível, executar `git filter-repo` removendo commits com credenciais e forçar atualização (`--force`), seguido de revogação/rotação das chaves antigas.
