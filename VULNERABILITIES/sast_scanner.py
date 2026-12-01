#!/usr/bin/env python3
"""
SAST Scanner defensivo para os dois repositórios originais do ecossistema GuiaSense.
Varre padrões de segurança, credenciais expostas, regras Firebase, sinks XSS e
antipadrões conhecidos sem depender de pacotes externos.
"""

from __future__ import annotations

import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path

EXTENSOES_ALVO = {".js", ".mjs", ".html", ".css", ".kt", ".java", ".ino", ".h", ".cpp", ".xml", ".json"}
PASTAS_IGNORADAS = {".git", "node_modules", "build", ".gradle", "gradle"}


@dataclass
class RegraSAST:
    id: str
    severidade: str
    descricao: str
    padrao: re.Pattern[str]
    filtro_arquivo: re.Pattern[str] | None = None


REGRAS = [
    RegraSAST(
        "SAST-01",
        "CRÍTICA",
        "Possível senha Wi-Fi hardcoded (WIFI_PASSWORD/WIFI_SENHA)",
        re.compile(r'#define\s+WIFI_(?:PASSWORD|SENHA(?:_PADRAO)?)\s+"[^"]+"'),
    ),
    RegraSAST(
        "SAST-02",
        "CRÍTICA",
        "Gravação de credenciais Wi-Fi no Firebase RTDB (credenciais_wifi)",
        re.compile(r'credenciais_wifi'),
        re.compile(r'\.(js|kt|ino|html)$'),
    ),
    RegraSAST(
        "SAST-03",
        "CRÍTICA",
        "Regra Firebase permissiva global ou auth != null sem isolamento por UID",
        re.compile(r'"\.(?:read|write)"\s*:\s*"(?:true|auth\s*!=\s*null)"'),
        re.compile(r'database\.rules\.json$'),
    ),
    RegraSAST(
        "SAST-04",
        "ALTA",
        "Possível chave privada / Service Account JSON",
        re.compile(r'"type"\s*:\s*"service_account"|BEGIN PRIVATE KEY'),
    ),
    RegraSAST(
        "SAST-05",
        "ALTA",
        "Firebase API Key exposta em código/config (verificar restrições no GCP)",
        re.compile(r'AIzaSy[0-9A-Za-z_-]{33}'),
    ),
    RegraSAST(
        "SAST-06",
        "ALTA",
        "Uso de set() na raiz 'configuracoes' (sobrescreve nós filhos)",
        re.compile(r"ref\(['\"]configuracoes['\"]\)\s*\.set\("),
    ),
    RegraSAST(
        "SAST-07",
        "ALTA",
        "Portal Wi-Fi SoftAP aberto (sem senha de proteção)",
        re.compile(r'WiFi\.softAP\(\s*(?:"[^"]+"|apName\.c_str\(\))\s*\)'),
    ),
    RegraSAST(
        "SAST-08",
        "MÉDIA",
        "Script externo HTTPS sem atributo integrity (SRI)",
        re.compile(r'<script[^>]+src=["\']https://[^"\']+["\'](?![^>]*integrity=)'),
        re.compile(r'\.html$'),
    ),
    RegraSAST(
        "SAST-09",
        "MÉDIA",
        "Android allowBackup=\"true\" habilitado",
        re.compile(r'android:allowBackup="true"'),
        re.compile(r'AndroidManifest\.xml$'),
    ),
    RegraSAST(
        "SAST-10",
        "MÉDIA",
        "Possível loop infinito while(1) em falha de hardware",
        re.compile(r'while\s*\(\s*1\s*\)\s*;'),
        re.compile(r'\.(ino|cpp|h)$'),
    ),
]


def localizar_repos() -> list[tuple[str, Path]]:
    candidatos = [
        ("GuiaSense", Path(os.environ.get("GUIASENSE_REPO", ""))),
        ("GuiaSense", Path("../GuiaSense")),
        ("GuiaSense", Path(r"C:\Users\aluno.fsa\.gemini\antigravity\brain\a8a9c906-6979-4be6-a71c-c9727de9238f\scratch\GuiaSense")),
        ("GuiaSense_N.Ediney", Path(os.environ.get("GUIASENSE_LEGACY_REPO", ""))),
        ("GuiaSense_N.Ediney", Path("../GuiaSense_N.Ediney")),
        ("GuiaSense_N.Ediney", Path(r"C:\Users\aluno.fsa\.gemini\antigravity\brain\a8a9c906-6979-4be6-a71c-c9727de9238f\scratch\GuiaSense_N.Ediney")),
    ]
    encontrados: dict[str, Path] = {}
    for nome, caminho in candidatos:
        if nome not in encontrados and str(caminho) not in ("", ".") and caminho.exists():
            encontrados[nome] = caminho.resolve()
    return list(encontrados.items())


def escanear_repo(nome: str, raiz: Path) -> list[dict[str, str | int]]:
    achados = []
    for root, dirs, files in os.walk(raiz):
        dirs[:] = [d for d in dirs if d not in PASTAS_IGNORADAS]
        for fname in files:
            fpath = Path(root) / fname
            if fpath.suffix.lower() not in EXTENSOES_ALVO:
                continue
            rel = fpath.relative_to(raiz).as_posix()
            # Ignora arquivos de documentação/slides para reduzir falso-positivo textual
            if rel.startswith("docs/"):
                continue
            try:
                conteudo = fpath.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            linhas = conteudo.splitlines()
            for regra in REGRAS:
                if regra.filtro_arquivo and not regra.filtro_arquivo.search(rel):
                    continue
                for idx, linha in enumerate(linhas, start=1):
                    if regra.padrao.search(linha):
                        trecho = linha.strip()
                        # Redação automática de senhas/chaves em relatório
                        trecho = re.sub(r'(AIzaSy)[0-9A-Za-z_-]{33}', r'\1***REDACTED***', trecho)
                        trecho = re.sub(r'(#define\s+WIFI_(?:PASSWORD|SENHA)\s+)"[^"]+"', r'\1"***REDACTED***"', trecho)
                        achados.append({
                            "repo": nome,
                            "id": regra.id,
                            "severidade": regra.severidade,
                            "arquivo": rel,
                            "linha": idx,
                            "descricao": regra.descricao,
                            "trecho": trecho[:120],
                        })
    return achados


def main() -> int:
    repos = localizar_repos()
    if not repos:
        print("ERRO: Nenhum repositório GuiaSense encontrado. Defina GUIASENSE_REPO e GUIASENSE_LEGACY_REPO.", file=sys.stderr)
        return 1

    todos = []
    for nome, caminho in repos:
        print(f"[SAST] Escaneando {nome} em {caminho}")
        todos.extend(escanear_repo(nome, caminho))

    print(f"\nTotal de achados SAST: {len(todos)}")
    for a in todos:
        print(f" - [{a['severidade']}] {a['id']} | {a['repo']}/{a['arquivo']}:{a['linha']} | {a['descricao']} -> {a['trecho']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
