# Regras de Validação de Esquema — Firebase Realtime Database

## Comparativo: Regra Atual (`GuiaSense/database.rules.json`) vs. Regra Endurecida (`FIREBASE/security_rules/realtime.rules`)

| Caminho / Campo | Regra Atual (`GuiaSense`) | Vulnerabilidade / Lacuna | Regra Endurecida (`realtime.rules`) |
|---|---|---|---|
| Raiz `/` | `.read: false`, `.write: false` | Adequada | Mantida (`.read: false`, `.write: false`) |
| Segregação de usuários | Inexistente (`configuracoes/usuario_id` e `estado_dispositivo` fixos) | **CRÍTICA (IDOR):** qualquer `auth != null` (inclusive anônimo externo) lê/sobrescreve o óculos único | Segregação sob `dispositivos/$deviceId` com `owner_uid === auth.uid`, `leitores/$uid` e `auth.token.device_id === $deviceId` |
| `configuracoes/alcance_maximo` | `newData.isNumber() && >= 0.5 && <= 2.0` | Adequada quanto ao range | Mantida |
| `configuracoes/timestamp` | `newData.isNumber()` | Aceita timestamps no futuro ou negativos | `newData.isNumber() && newData.val() <= now` |
| `estado_dispositivo/ultima_distancia` | `newData.isNumber() && >= -1 && <= 10` | Adequada (`-1` = livre, `0..2.2` = sensor) | Mantida |
| `estado_dispositivo/vibracao_atual` | `newData.isString() && matches(/^(Nenhuma\|Leve\|Media\|Forte)$/)` | Adequada | Mantida |
| `estado_dispositivo/alcance_maximo` | `newData.isNumber()` | Sem faixa `[0.5, 2.0]`! | `newData.isNumber() && newData.val() >= 0.5 && newData.val() <= 2.0` |
| `estado_dispositivo/ultima_atualizacao` | `newData.isNumber()` | **ALTA:** aceita timestamp futuro (`9999999999999`), permitindo forjar "online" infinito | `newData.isNumber() && newData.val() <= now && newData.val() >= 1700000000000` |
| `credenciais_wifi` | Bloqueado por `.write: false` na raiz (se regras publicadas!) | Site legado (`GuiaSense_N.Ediney`) gravava senha em texto puro nesse nó | Bloqueado explicitamente pela raiz + `$outro: false`; exige exclusão manual no Console |

## Hotfix Imediato para v1.0 (Compatível sem Alterar Firmware/App)

Caso ainda não seja possível migrar o firmware para `dispositivos/$deviceId`, aplicar no mínimo estas correções em `database.rules.json` antes de publicar:

```json
"alcance_maximo": { ".validate": "newData.isNumber() && newData.val() >= 0.5 && newData.val() <= 2.0" },
"ultima_atualizacao": { ".validate": "newData.isNumber() && newData.val() <= now" },
"timestamp": { ".validate": "newData.isNumber() && newData.val() <= now" }
```

E **desabilitar escrita anônima livre em produção** assim que os dispositivos receberem contas vinculadas (e-mail/senha ou Custom Token).
