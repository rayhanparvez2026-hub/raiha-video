#!/usr/bin/env python3
"""store_skill.py <file.skill>: keep the skill as skills/<name>/ (SKILL.md, references, template) so it can be chosen per video."""
import glob, os, re, shutil, sys, zipfile
tmp = '/tmp/skill_s'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
zipfile.ZipFile(sys.argv[1]).extractall(tmp)
roots = [os.path.dirname(p) for p in glob.glob(tmp + '/**/SKILL.md', recursive=True)]
if not roots: print('no SKILL.md'); sys.exit(2)
root = sorted(roots, key=len)[0]
m = re.search(r'^name:\s*([A-Za-z0-9_-]+)', open(os.path.join(root, 'SKILL.md'), encoding='utf-8').read(), re.M)
name = (m.group(1) if m else os.path.basename(root)).lower()
if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{1,60}', name): print('bad skill name', name); sys.exit(3)
dst = os.path.join('skills', name); shutil.rmtree(dst, ignore_errors=True)
shutil.copytree(root, dst, ignore=shutil.ignore_patterns('node_modules', '.git'))
print('stored', name)
