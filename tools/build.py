#!/usr/bin/env python3
"""Собирает src/*.gs в dist/bundle.gs. Запускать не обязательно —
готовый bundle.gs уже лежит в dist/ и обновляется вместе со сборкой."""
import os, glob, datetime

SRC = sorted(glob.glob('src/*.gs'))
out = ['/* DCL Companion — СОБРАННЫЙ КОД. Не редактируйте здесь.',
       '   Источник: src/*.gs   Файлов: %d   Собрано: %s */' % (len(SRC), datetime.date.today()), '']
for f in SRC:
    out.append('\n/* ==================== %s ==================== */' % os.path.basename(f))
    out.append(open(f, encoding='utf-8').read())
os.makedirs('dist', exist_ok=True)
open('dist/bundle.gs', 'w', encoding='utf-8').write('\n'.join(out))
print('dist/bundle.gs: %d файлов, %d КБ' % (len(SRC), len('\n'.join(out)) // 1024))
