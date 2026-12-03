#!/usr/bin/env python3
"""install_skill.py <file.skill>: install a Remotion video skill (folder with SKILL.md and template/) into this factory.
The template replaces the current one; Raiha's own glue files are kept."""
import os, re, shutil, sys, zipfile, glob
z = sys.argv[1]; tmp = '/tmp/skill_x'
if os.path.isdir(z): tmp = z            # a stored skill folder (skills/<name>)
else:
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    zipfile.ZipFile(z).extractall(tmp)
roots = [os.path.dirname(p) for p in glob.glob(tmp + '/**/SKILL.md', recursive=True)]
if not roots: print('no SKILL.md in the file'); sys.exit(2)
root = sorted(roots, key=len)[0]
tpl = os.path.join(root, 'template')
if not os.path.isdir(os.path.join(tpl, 'src')): print('this skill has no template/src (not a Remotion video skill)'); sys.exit(3)
KEEP = {'.github', '.gitignore', 'jobs', 'skill', 'node_modules', 'out', '.git',
        'tools/author.py', 'tools/finish_pro.sh', 'tools/fallback_plan.py', 'tools/tts.py', 'tools/make_story.py', 'tools/install_skill.py',
        'src/auto.tsx', 'src/story.json', 'skills'}
# remove old template files (not the kept glue), then copy the new template
for top in ['src', 'public', 'tools']:
    for dp, _, fs in os.walk(top):
        for f in fs:
            p = os.path.join(dp, f).replace('\\', '/')
            if p not in KEEP: os.remove(p)
for f in ['gen-sfx.mjs', 'package.json', 'package-lock.json', 'tsconfig.json']:
    if os.path.exists(f): os.remove(f)
for dp, dns, fs in os.walk(tpl):
    dns[:] = [d for d in dns if d != 'node_modules']
    for f in fs:
        src = os.path.join(dp, f); rel = os.path.relpath(src, tpl).replace('\\', '/')
        if rel in KEEP: continue
        os.makedirs(os.path.dirname(rel) or '.', exist_ok=True); shutil.copy(src, rel)
# skill docs for the AI author
shutil.rmtree('skill', ignore_errors=True); os.makedirs('skill')
shutil.copy(os.path.join(root, 'SKILL.md'), 'skill/SKILL.md')
for f in glob.glob(os.path.join(root, 'references', '*.md')): shutil.copy(f, 'skill/')
sc = open('src/scenes.tsx', encoding='utf-8').read().split('\n') if os.path.exists('src/scenes.tsx') else []
open('skill/scenes.sample.txt', 'w', encoding='utf-8').write('\n'.join(sc[:95] + ['', '// ... more scenes in the same style ...', ''] + sc[-9:]))
# auto mode (make-video.yml) renders src/auto.tsx; pro mode switches to src/scenes.tsx itself
v = open('src/Video.tsx', encoding='utf-8').read()
v = v.replace("import { SCENES } from './scenes';", "import { AUTO_SCENES as SCENES } from './auto';")
open('src/Video.tsx', 'w', encoding='utf-8').write(v)
print('installed from', root)
