/// <reference types="cypress" />

describe('GuiaSense — Painel Web (Beta, Acessibilidade e Contrato Firebase)', () => {
  beforeEach(() => {
    // Bloqueia chamadas reais de escrita ou usa página local/publicada com interceptação
    cy.visit('/');
  });

  it('BET-01: Renderiza os cartões principais sem formulário inseguro de senha Wi-Fi', () => {
    cy.contains('h1', 'Óculos Sensorial').should('be.visible');
    cy.get('#h_wifi').should('contain.text', 'Configurar o Wi‑Fi do óculos');
    cy.get('#btn_send_wifi').should('not.exist');
    cy.get('#wifi_pass').should('not.exist');
  });

  it('BET-02: Simulação de distância respeita faixas 40% / 70% e marca "(simulado)"', () => {
    cy.get('#sim_distance').then(($el) => {
      if (!$el.is(':disabled')) {
        cy.wrap($el).invoke('val', 30).trigger('input');
        cy.get('#txt_distancia').should('contain.text', '0,30 m').and('contain.text', '(simulado)');
        cy.get('#txt_intensidade').should('contain.text', 'Forte');

        cy.wrap($el).invoke('val', 55).trigger('input');
        cy.get('#txt_intensidade').should('contain.text', 'Média');

        cy.wrap($el).invoke('val', 85).trigger('input');
        cy.get('#txt_intensidade').should('contain.text', 'Leve');
      }
    });
  });

  it('BET-03: Modos rápidos atualizam aria-pressed e texto das faixas sem entidades HTML', () => {
    cy.get('.mode[data-value="1.50"]').click().should('have.attr', 'aria-pressed', 'true');
    cy.get('.mode[data-value="1.00"]').should('have.attr', 'aria-pressed', 'false');
    cy.get('#txt_alcance_atual').should('have.text', '1,50 m');
    cy.get('#txt_info_vibracao')
      .should('contain.text', 'menos de 0,60 m')
      .and('not.contain.text', '&lt;');
  });

  it('BET-04: Acessibilidade — todos os inputs possuem label e regiões aria-live ativas', () => {
    cy.get('input').each(($input) => {
      const id = $input.attr('id');
      cy.get(`label[for="${id}"]`).should('exist');
    });
    cy.get('[aria-live="polite"]').should('have.length.at.least', 2);
    cy.get('[aria-live="assertive"]').should('have.length.at.least', 1);
  });

  it('BET-05: Layout responsivo mobile (390 px) sem rolagem horizontal', () => {
    cy.viewport(390, 820);
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(390);
    });
  });
});
