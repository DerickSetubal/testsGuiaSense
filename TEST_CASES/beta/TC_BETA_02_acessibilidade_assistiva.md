# Casos de Teste Beta — Acessibilidade Assistiva (`TC_BETA_02`)

Por se tratar de uma tecnologia assistiva destinada a pessoas com deficiência visual, a acessibilidade é requisito crítico de aceitação.

## Casos de Teste

| ID | Plataforma | Critério / Diretriz | Procedimento | Resultado Esperado | Tipo |
|---|---|---|---|---|---|
| `BET-02-01` | Android | Accessibility Test Framework (contraste, alvo ≥ 48dp, rótulos) | Rodar `AcessibilidadeTest.kt` clicando em `rb_perto`, `rb_medio`, `btn_salvar` | 0 violações reportadas pelo `AccessibilityChecks` | Automatizado (Espresso ATF) |
| `BET-02-02` | Android | TalkBack no `SeekBar` de alcance | Ativar TalkBack e focar/ajustar `seekbar_alcance` para 1,50 m | TalkBack anuncia `contentDescription = "Alcance máximo de detecção"` e `stateDescription = "1,50 metros"` (não porcentagem abstrata) | Automatizado (`MainActivityUiTest`) + Manual TalkBack |
| `BET-02-03` | Android | Leituras com texto livre de entidades HTML | Ler `txt_info_vibracao` com TalkBack | Fala `"menos de 0,40 m"` e nunca `"&lt; 0,40 m"` | Automatizado + Manual |
| `BET-02-04` | Web | Rótulos associados a todos os controles `<input>` | Inspecionar `sim_distance` e `seekbar_alcance` no DOM | Todos possuem `<label for="...">` válido; nenhum controle sem nome acessível | Automatizado (Cypress / CDP) |
| `BET-02-05` | Web | Regiões dinâmicas `aria-live` e `role="status"` | Verificar `#txt_status_conexao`, `#txt_intensidade`, `#txt_feedback` | Status e feedback possuem `role="status"` + `aria-live="polite"`; intensidade possui `aria-live="assertive"` | Automatizado (Cypress / CDP) |
| `BET-02-06` | Web | Navegação exclusiva por teclado (`Tab`, `Enter`, `Espaço`, Setas) | Navegar pelos botões rápidos, sliders e botão salvar apenas via teclado | Ordem de foco lógica, `:focus-visible` com contorno azul 3 px (`outline: 3px solid var(--primary)`), botões alteram `aria-pressed` | Automatizado (Cypress) + Manual |
| `BET-02-07` | Web | Semântica de contraste de texto `.muted` | Avaliar `#888` (`var(--muted)`) sobre `#fff` nos cards | **Alerta de Usabilidade (Baixa/Média)**: `#888888` sobre `#FFFFFF` possui razão de contraste ~3.54:1 (abaixo de 4.5:1 WCAG AA para texto normal). Recomenda-se escurecer para `#595959` (7.0:1). | Inspeção Estática CSS |
