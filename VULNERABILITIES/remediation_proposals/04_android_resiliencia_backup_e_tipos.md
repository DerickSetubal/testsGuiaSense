# Proposta de Remediação 04 — Android (`allowBackup`, Resiliência Offline e Tipos RTDB)

**Vulnerabilidades e Bugs Tratados:** `VULN-10` (`allowBackup="true"`), `VULN-11` (auth offline sem retry no `MonitorService.kt`), `ALP-03-04` (leitura de `Long` quando RTDB contém `Double`).

---

## 1. Desabilitar Backup Automático de Dados Sensíveis (`AndroidManifest.xml`)

Em `GuiaSense.app/app/src/main/AndroidManifest.xml`, alterar:

```xml
<application
    android:allowBackup="false"
    android:dataExtractionRules="@xml/data_extraction_rules"
    android:fullBackupContent="@xml/backup_rules"
    ... >
```

## 2. Retry com Backoff em `MonitorService.kt` Quando Offline

Atualmente (`MonitorService.kt:141-146`), se `signInAnonymously()` falhar porque o celular está sem internet no momento em que o usuário inicia o serviço, o serviço nunca retenta autenticar quando a rede volta.

```kotlin
private val handler = Handler(Looper.getMainLooper())
private var tentativasAuth = 0

private fun autenticarEEscutar() {
    if (!AppConfig.firebaseHabilitado) {
        atualizarNotificacaoServico("Modo de teste (sem Firebase)")
        return
    }
    val auth = FirebaseAuth.getInstance()
    val escutar = {
        tentativasAuth = 0
        val db = FirebaseDatabase.getInstance()
        refOffset = db.getReference(".info/serverTimeOffset").also { it.addValueEventListener(listenerOffset) }
        refEstado = db.getReference(AlertaVibracao.PATH_ESTADO).also { it.addValueEventListener(listenerEstado) }
    }
    if (auth.currentUser != null) {
        escutar()
    } else {
        auth.signInAnonymously()
            .addOnSuccessListener { escutar() }
            .addOnFailureListener { e ->
                Log.e(TAG, "Falha no login anônimo (tentativa ${tentativasAuth + 1})", e)
                atualizarNotificacaoServico("Sem conexão — tentando reconectar ao Firebase…")
                if (rodando) {
                    val delayMs = (2_000L shl tentativasAuth.coerceAtMost(4)) // 2s, 4s, 8s, 16s, 32s
                    tentativasAuth++
                    handler.postDelayed({ if (rodando) autenticarEEscutar() }, delayMs)
                }
            }
    }
}
```

Lembrar de limpar `handler.removeCallbacksAndMessages(null)` em `onDestroy()`.

## 3. Leitura Segura de Números em `EstadoOculos.kt`

Evitar risco de `DatabaseException` caso algum nó numérico seja gravado como `Double` onde se espera `Long`:

```kotlin
val atualizadoEmMs = (s.child("ultima_atualizacao").value as? Number)?.toLong()
val distanciaM = (s.child("ultima_distancia").value as? Number)?.toDouble()
```
