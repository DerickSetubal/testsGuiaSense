# Proposta de Remediação 01 — Segregação Multi-dispositivo e Endurecimento do Firebase RTDB

**Vulnerabilidades Tratadas:** `VULN-03` (IDOR / `auth != null` global), `VULN-06` (timestamp futuro / faixa de eco), `VULN-07` (Firestore/Storage sem regras), `VULN-08` (API Keys sem restrição).

---

## 1. Mudança de Arquitetura de Dados (v2.0 Recomendada)

Substituir os nós globais únicos (`estado_dispositivo` e `configuracoes/usuario_id`) por árvore segregada por dispositivo (`dispositivos/$deviceId`) vinculada ao UID do proprietário (`owner_uid`) e ao Custom Claim do hardware (`auth.token.device_id`):

```text
dispositivos/
  oculos_001/
    owner_uid: "<uid_do_usuario_autenticado>"
    leitores/
      "<uid_familiar>": true
    configuracoes/
      alcance_maximo: 1.50
      timestamp: 1700000000000
    estado_dispositivo/
      ultima_distancia: 0.42
      vibracao_atual: "Media"
      alcance_maximo: 1.50
      conectado: true
      ultima_atualizacao: 1700000000000
```

## 2. Regras Aplicáveis Imediatamente

- **Realtime Database:** Arquivo completo pronto em `FIREBASE/security_rules/realtime.rules`.
- **Cloud Firestore:** Arquivo *deny-all* pronto em `FIREBASE/security_rules/firestore.rules`.
- **Firebase Storage:** Arquivo *deny-all* pronto em `FIREBASE/security_rules/storage.rules`.

## 3. Autenticação Segura no Ecossistema

1. **App Android e Painel Web:** Substituir `signInAnonymously()` por **Firebase Auth com E-mail/Senha (ou Google Sign-In)** para o usuário principal e familiares.
2. **ESP32-C3:** Provisionar credencial própria do dispositivo (ou Custom Token emitido por uma Cloud Function de pareamento via QR Code/PIN) contendo o claim `device_id`.
3. **Google Cloud Console:**
   - Restringir a chave Web (`index.html`) por *HTTP referrers*: `https://guiasense.github.io/*`.
   - Restringir a chave Android (`google-services.json`) pelo package `com.guiasense.dehjp` e fingerprint SHA-1 de assinatura.
   - Habilitar **Firebase App Check** (Play Integrity no Android e reCAPTCHA Enterprise/v3 na Web).
