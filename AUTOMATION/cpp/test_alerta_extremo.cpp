// Suíte C++ nativa de testes Alfa + Extremos para firmware/GuiaSense/alerta.h
// Compilação: g++ -std=c++17 -Wall -Wextra -O2 AUTOMATION/cpp/test_alerta_extremo.cpp -o AUTOMATION/cpp/test_alerta_extremo.exe

#include <cassert>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <limits>
#include <string>

#if __has_include("../../../.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/GuiaSense/firmware/GuiaSense/alerta.h")
#include "../../../.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/GuiaSense/firmware/GuiaSense/alerta.h"
#elif __has_include("alerta.h")
#include "alerta.h"
#else
#error "alerta.h nao encontrado; ajuste o include -I para o repositorio GuiaSense/firmware/GuiaSense"
#endif

using namespace guiasense;

int main() {
    // 1. Testes Alfa (faixas padrao 40% / 70% / 100%)
    assert(classificar(0.00f, 1.00f) == Nivel::Forte);
    assert(classificar(0.39f, 1.00f) == Nivel::Forte);
    assert(classificar(0.40f, 1.00f) == Nivel::Media);
    assert(classificar(0.69f, 1.00f) == Nivel::Media);
    assert(classificar(0.70f, 1.00f) == Nivel::Leve);
    assert(classificar(0.99f, 1.00f) == Nivel::Leve);
    assert(classificar(1.00f, 1.00f) == Nivel::Nenhuma);

    // 2. Escala com 1.50m e 2.00m
    assert(classificar(0.59f, 1.50f) == Nivel::Forte);
    assert(classificar(0.60f, 1.50f) == Nivel::Media);
    assert(classificar(1.04f, 1.50f) == Nivel::Media);
    assert(classificar(1.05f, 1.50f) == Nivel::Leve);
    assert(classificar(1.50f, 1.50f) == Nivel::Nenhuma);

    // 3. Limites extremos de sensor (uint16_t)
    assert(std::fabs(leituraParaMetros(0, false) - 0.0f) < 1e-6f);
    assert(std::fabs(leituraParaMetros(2200, false) - 2.2f) < 1e-6f);
    assert(leituraParaMetros(2201, false) == SEM_OBSTACULO);
    assert(leituraParaMetros(8190, false) == SEM_OBSTACULO);
    assert(leituraParaMetros(std::numeric_limits<uint16_t>::max(), false) == SEM_OBSTACULO);
    assert(leituraParaMetros(100, true) == SEM_OBSTACULO);

    // 4. Limites extremos de float (NaN, +Inf, -Inf, subnormal, negativo)
    const float qnan = std::numeric_limits<float>::quiet_NaN();
    const float inf = std::numeric_limits<float>::infinity();
    assert(limitarAlcance(qnan) == ALCANCE_PADRAO_M);
    assert(limitarAlcance(-inf) == ALCANCE_PADRAO_M);
    assert(limitarAlcance(0.0f) == ALCANCE_PADRAO_M);
    assert(limitarAlcance(-10.0f) == ALCANCE_PADRAO_M);
    assert(limitarAlcance(0.10f) == ALCANCE_MIN_M);
    assert(limitarAlcance(50.0f) == ALCANCE_MAX_M);
    // Nota de extremo: limitarAlcance(+Inf) retorna ALCANCE_MAX_M (2.0f) porque +Inf > 0 e +Inf > 2.0f
    assert(limitarAlcance(inf) == ALCANCE_MAX_M);

    assert(classificar(SEM_OBSTACULO, 1.0f) == Nivel::Nenhuma);
    assert(classificar(-0.0001f, 1.0f) == Nivel::Nenhuma);
    assert(classificar(0.5f, 0.0f) == Nivel::Nenhuma);

    // 5. Contrato textual sem acento para o Firebase
    assert(std::string(nomeNivel(Nivel::Forte)) == "Forte");
    assert(std::string(nomeNivel(Nivel::Media)) == "Media");
    assert(std::string(nomeNivel(Nivel::Leve)) == "Leve");
    assert(std::string(nomeNivel(Nivel::Nenhuma)) == "Nenhuma");

    std::cout << "[C++ FIRMWARE TEST] Todos os asserts Alfa e Extremos em alerta.h passaram com sucesso!\n";
    return 0;
}
