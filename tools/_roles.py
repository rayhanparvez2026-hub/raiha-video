"""Helper for the add_*.py tools: lets the new shaded colours follow `skin` / `shirt` / `shoes` recolouring.

figures.tsx recolours a character by exact hex match against the lists in src/roles.json, so every extra
shade a tool draws (neck shadow, collar edge, finger gaps, sole ...) must be listed there too, otherwise it
would stay the old colour when a scene changes the character's skin, shirt or shoes.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'src', 'roles.json')


def register(char, role, colors):
    with open(PATH, encoding='utf-8') as fh:
        data = json.load(fh)
    table = data.get(char, {}).get(role)
    if table is None:       # this character has no such role (e.g. ghosts): nothing to recolour
        return 0
    added = 0
    for c in colors:
        c = c.lower()
        if c not in table['c']:
            table['c'].append(c)
            added += 1
    if added:
        with open(PATH, 'w', encoding='utf-8') as fh:
            json.dump(data, fh, indent=2, ensure_ascii=False)
            fh.write('\n')
    return added
