import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isWin = process.platform === 'win32';
const outBin = path.resolve('AUTOMATION/cpp', isWin ? 'test_alerta_extremo.exe' : 'test_alerta_extremo');
const src = path.resolve('AUTOMATION/cpp/test_alerta_extremo.cpp');

const includeCandidates = [
  process.env.GUIASENSE_REPO && path.join(process.env.GUIASENSE_REPO, 'firmware/GuiaSense'),
  path.resolve('../GuiaSense/firmware/GuiaSense'),
  'C:/Users/aluno.fsa/.gemini/antigravity/brain/a8a9c906-6979-4be6-a71c-c9727de9238f/scratch/GuiaSense/firmware/GuiaSense',
].filter(Boolean);

const incDir = includeCandidates.find((p) => fs.existsSync(path.join(p, 'alerta.h')));
if (!incDir) {
  console.error('alerta.h não encontrado. Defina GUIASENSE_REPO.');
  process.exit(1);
}

execFileSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-O2', '-I', incDir, src, '-o', outBin], { stdio: 'inherit' });
execFileSync(outBin, [], { stdio: 'inherit' });
