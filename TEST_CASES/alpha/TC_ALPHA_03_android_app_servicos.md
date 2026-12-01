# Casos de Teste Alfa — App Android (`TC_ALPHA_03`)

**Arquivos Alvo (`GuiaSense/GuiaSense.app`):**
- `AlertaVibracao.kt`, `EstadoOculos.kt`, `MainActivity.kt`, `MonitorService.kt`, `AndroidManifest.xml`
- Testes unitários existentes: `AlertaVibracaoTest.kt`
- Regressão: `GuiaSense_N.Ediney/MainActivity.kt`

---

## Casos de Teste

| ID | Cenário | Pré-condição | Passos / Entrada | Resultado Esperado | Tipo |
|---|---|---|---|---|---|
| `ALP-03-01` | Parser `EstadoOculos.de(DataSnapshot)` com snapshot válido | Snapshot RTDB completo | `{ ultima_distancia: 0.45, vibracao_atual: "Media", ultima_atualizacao: 1700000000000 }` | Retorna `EstadoOculos(0.45, Nivel.MEDIA, 1700000000000L)` | Automatizado (JUnit/Robolectric) |
| `ALP-03-02` | Parser `EstadoOculos.de(DataSnapshot)` com snapshot inexistente | Snapshot vazio (`!s.exists()`) | `DataSnapshot` vazio | Retorna `null` sem lançar exceção | Automatizado (JUnit/Robolectric) |
| `ALP-03-03` | Parser `Nivel.doFirebase()` com variações de caixa, espaços e desconhecidos | — | `"Forte"`, `"Media"`, `" leve "`, `null`, `"???"`, `"Média"` (com acento) | `FORTE`, `MEDIA`, `LEVE`, `NENHUMA`, `NENHUMA`, `NENHUMA` (sem crash) | Automatizado (`AlertaVibracaoTest`) |
| `ALP-03-04` | Coerção numérica em `ultima_atualizacao` (risco de `float` no RTDB) | RTDB aceita `isNumber()` | Gravar `ultima_atualizacao = 1700000000000.5` (double) | **Risco detectado**: `s.child("ultima_atualizacao").getValue(Long::class.java)` trunca/pode falhar conforme SDK; validar conversão segura via `Number` | Manual / Android Studio |
| `ALP-03-05` | Exclusão mútua dos botões `Perto` e `Medio` dentro de `MaterialCardView` | `MainActivity` aberta | Clicar em `rb_medio` e depois `rb_perto` | Apenas um `RadioButton` fica marcado (`isChecked = true`); regressão #24 não ocorre | Automatizado (Espresso `MainActivityUiTest`) |
| `ALP-03-06` | `SeekBar` mínimo 50 cm e atualização sem desmarcar ao sincronizar do banco | `MainActivity` aberta | Arrastar `SeekBar` para 0% e depois aplicar `1.50` via código | Mínimo permanece `0,50 m` (sem divisão por zero); `fromUser=false` não limpa seleção | Automatizado (Espresso `MainActivityUiTest`) |
| `ALP-03-07` | Anti-flood de notificações e repetição periódica no `MonitorService` | Serviço rodando | Sequência: `FORTE` em t=0ms, `MEDIA` em t=300ms, `FORTE` em t=3500ms | Alerta em t=0ms; bloqueado em t=300ms (`< 800 ms`); re-alerta em t=3500ms (`>= 3000 ms` para `>= MEDIA`) | Automatizado (Robolectric) / Manual |
| `ALP-03-08` | Cancelamento imediato do alerta quando obstáculo sai (`NENHUMA`) ou óculos fica offline | Notificação `ID_NOTIF_ALERTA` ativa | Receber `Nivel.NENHUMA` ou `ultima_atualizacao` > 5 s | Chama `nm.cancel(ID_NOTIF_ALERTA)` e atualiza notificação fixa para `"Óculos offline — aguardando sinal"` | Manual / Android |
| `ALP-03-09` | Falha de `signInAnonymously()` quando o app sobe sem internet | Celular em Modo Avião | Iniciar `MonitorService`, aguardar erro de auth, religar Wi-Fi/4G | **Defeito observado**: `MonitorService.autenticarEEscutar()` entra no `addOnFailureListener` e não agenda nova tentativa ao restaurar conectividade | Manual / Android (Bug identificado) |
| `ALP-03-10` | Formatação de textos sem entidades HTML literais | `AlertaVibracao.textoFaixas(1.0)` | Verificar string gerada | Contém `"menos de 0,40 m → Vibração Forte"` e NÃO contém `"&lt;"` | Automatizado (`AlertaVibracaoTest`) |
