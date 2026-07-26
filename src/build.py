#!/usr/bin/env python3
"""Build the self-contained app.html from app-src.html + model.js.

Three things this guards against, each of which has bitten already:
  1. External <script src> — the sibling file is not always available.
  2. Two script blocks — some viewers isolate each block's scope, so a
     top-level const in one is invisible to the next.
  3. const/let at the top of the model — lexical bindings are subject to the
     temporal dead zone and to any wrapper a host might add. The model's
     top-level declarations are rewritten to var, which is hoisted and
     function scoped, so the app can reach them however the file is wrapped.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))

model = open(os.path.join(HERE,'model.js')).read()
model = model[:model.index("if(typeof module !== 'undefined')")].rstrip() + '\n'

# 3. top-level const -> var (column 0 only; nested declarations are untouched)
model, n_const = re.subn(r'(?m)^const\s+([A-Za-z_$][\w$]*)\s*=', r'var \1 =', model)

app = open(os.path.join(HERE,'app-src.tmpl')).read()
marker = '/* @@MODEL@@ */'
assert app.count(marker) == 1, f'marker appears {app.count(marker)} times; must be exactly once'
app = app.replace(marker, '/* ---- model, inlined from model.js ---- */\n' + model, 1)

# 2. single script block, wrapped so nothing depends on global scope
open_tag = '<script>\n/* ---- model'
i = app.index(open_tag) + len('<script>')
j = app.index('</script>', i)
app = app[:i] + '\n(function(){\n' + app[i:j] + '\n})();\n' + app[j:]

ext = len(re.findall(r'<script[^>]*src=', app))
inline = re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>', app, re.S)
assert ext == 0, f'{ext} external script tags; the file must stand alone'
assert len(inline) == 1, f'{len(inline)} inline script blocks; must be exactly 1'
assert inline[0].lstrip().startswith('(function()'), 'script body is not wrapped'
assert '</script' not in inline[0], 'script body contains a closing tag'

open(os.path.join(HERE,'..','index.html'), 'w').write(app)
print(f'index.html built, {len(app)} bytes | 1 script block | {n_const} model declarations hoisted to var')
