# Casos de Teste Beta — Personas e Jornadas Ponta-a-Ponta (`TC_BETA_01`)

> **Nota de Escopo Real do Ecossistema:** Nos dois repositórios auditados (`GuiaSense` e `GuiaSense_N.Ediney`), a autenticação implementada é exclusivamente **Firebase Auth Anônima** (`signInAnonymously()`), sem telas de cadastro com e-mail/senha, login nominal, logout explícito ou perfil de usuário. Os cenários `BET-01-01` a `BET-01-05` cobrem as jornadas reais existentes; `BET-01-06` documenta a lacuna funcional para evolução multiusuário.

---

## Personas Simuladas

- **Persona A — Clara (Pessoa com deficiência visual, 29 anos):** Usa Android 14 com TalkBack ativo e Galaxy Watch pareado. Caminha em corredor interno com obstáculos entre 0,30 m e 1,80 m.
- **Persona B — Marcos (Familiar/Cuidador, 42 anos):** Usa Chrome no desktop/celular para acompanhar o painel web (`https://guiasense.github.io/GuiaSense/`) e ajustar o alcance de 1,00 m para 1,50 m.
- **Persona C — Visitante / Avaliador de Banca:** Abre o painel web sem óculos ligado para testar a simulação de distância.

---

## Casos de Teste E2E

| ID | Persona | Jornada / Fluxo | Passos | Critério de Aceitação | Execução |
|---|---|---|---|---|---|
| `BET-01-01` | Clara | Primeiro uso do App Android e ativação de alertas | 1. Abrir app.<br>2. Tocar em **Iniciar alertas no relógio**.<br>3. Conceder permissão `POST_NOTIFICATIONS` (Android 13+).<br>4. Bloquear tela do celular. | Notificação fixa `"GuiaSense monitorando"` aparece; ao aproximar objeto a 0,30 m, relógio recebe 3 pulsos longos (`Forte 🔴`) mesmo com tela desligada. | Manual (Android + Watch) / Parcial Espresso (`MainActivityUiTest`) |
| `BET-01-02` | Clara | Transição contínua de aproximação e afastamento | 1. Obstáculo a 1,20 m (alcance 1,00 m).<br>2. Aproximar para 0,85 m → 0,55 m → 0,25 m.<br>3. Afastar para 1,50 m. | Sequência exata: silêncio → 1 pulso curto (Leve) → 2 pulsos (Média, repete 3 s) → 3 pulsos longos (Forte, repete 3 s) → notificação cancelada ao ficar livre. | Manual (Bancada + Watch) |
| `BET-01-03` | Marcos | Acompanhamento ao vivo e alteração remota para Modo Médio (`1,50 m`) | 1. Abrir painel web com óculos ligado.<br>2. Confirmar indicador verde `"Óculos conectado (ao vivo)"`.<br>3. Clicar em **Médio (1,50 m)**.<br>4. Verificar App Android e Serial do ESP32. | Web exibe `✅ Alcance de 1,50 m enviado ao óculos`; ESP32 loga `Alcance alterado: 1.00 m -> 1.50 m`; App Android atualiza `rb_medio` e `txt_alcance_atual` para `1,50 m` automaticamente. | Automatizado (Cypress/CDP para Web) + Manual (ESP32/App) |
| `BET-01-04` | Visitante | Simulação local sem hardware conectado | 1. Abrir painel web com óculos desligado.<br>2. Aguardar > 5 s.<br>3. Arrastar slider `Simular distância` de `250` até `20`. | Status exibe `"Óculos offline — último sinal: ..."` (ou `"Aguardando..."`), distância exibe sufixo `(simulado)`, barra muda de cor (amarelo → laranja → vermelho). | Automatizado (`AUTOMATION/cypress/e2e/guiasense_painel.cy.js`) |
| `BET-01-05` | Marcos | Parar monitoramento e feedback de permissão negada | 1. No Android, negar `POST_NOTIFICATIONS` ao tocar em Iniciar.<br>2. Conceder posteriormente e iniciar.<br>3. Tocar em **Parar alertas no relógio**. | Ao negar: exibe em vermelho `"Sem permissão de notificação o relógio não vibra."`. Ao parar: serviço encerra e notificação de alerta é removida. | Manual / Espresso |
| `BET-01-06` | Todos | **[LACUNA]** Cadastro, Login, Recuperação de Senha, Perfil e Logout | — | **Não aplicável na v1.0 atual** (somente login anônimo automático). Requisito mapeado para v2.0 com segregação por usuário (`users/$uid`). | Lacuna Documentada |
