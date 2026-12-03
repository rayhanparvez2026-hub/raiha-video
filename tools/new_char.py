#!/usr/bin/env python3
"""Make a NEW library character from the closest existing one (same rig, new colours).

Use it when a story role needs a look that a per-scene custom look cannot give cleanly
(e.g. a character that appears in every scene and should have its own name), or when the
user asks for a new character. Nothing is drawn by hand: the SVG of the closest character
is copied, renamed, recoloured, registered in src/roles.json and rebuilt.

    python3 tools/new_char.py --list
    python3 tools/new_char.py NEW_NAME --from CLOSEST [--title "..."] [--skin #hex] [--shirt #hex]
                              [--pants #hex] [--hair #hex] [--shoes #hex] [--cap #hex]
                              [--border #hex] [--blouse #hex] [--body #hex]
                              [--map #old=#new ...] [--force]

Examples:
    python3 tools/new_char.py rickshaw-driver --from bearded-man --skin #8a5a3a --shirt #f4efe0 --pants #3b7a57
    python3 tools/new_char.py village-girl --from girl-purple --shirt #e67e22 --hair #3a2a1c

After it runs, use the character as {...CAST['NEW_NAME']} (CAST is built from the library).
Props (glasses, mustache, lungi, long) are not baked in: add them with the usual Look props.
Names: lowercase letters, digits and hyphens only.
"""
import argparse, glob, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHAR_DIR = os.path.join(ROOT, 'public', 'characters')
ROLES_PATH = os.path.join(ROOT, 'src', 'roles.json')
ROLE_KEYS = ['skin', 'shirt', 'pants', 'hair', 'shoes', 'cap', 'border', 'blouse', 'body']


def hex6(h):
    h = h.strip().lower()
    if not re.fullmatch(r'#([0-9a-f]{3}|[0-9a-f]{6})', h):
        sys.exit('not a hex colour: %s' % h)
    return '#' + ''.join(c * 2 for c in h[1:]) if len(h) == 4 else h


def rgb(h):
    h = hex6(h)
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def shade(orig, base, target):
    """same lighter/darker variant of `target` as `orig` was of `base` (matches figures.tsx)"""
    r = lum(rgb(orig)) / max(1, lum(rgb(base)))
    return '#' + ''.join('%02x' % max(0, min(255, round(v * r))) for v in rgb(target))


def recolor(svg, rules):
    """rules: list of (mapping {old: new}, parts or None). Same part logic as figures.tsx."""
    depth, part, part_depth = 0, None, 0

    def tag_sub(m):
        nonlocal depth, part, part_depth
        tag = m.group(0)
        if tag == '</g>':
            if part and depth == part_depth:
                part = None
            depth -= 1
            return tag
        if re.match(r'<g[\s>]', tag) and not tag.endswith('/>'):
            depth += 1
            pm = re.search(r'data-part="([^"]+)"', tag)
            if pm and pm.group(1) != 'rig' and not part:
                part, part_depth = pm.group(1), depth

        def col(cm):
            k = hex6(cm.group(2))
            for mp, parts in rules:
                if parts and not (part and any(part.startswith(q) for q in parts)):
                    continue
                if k in mp:
                    return '%s="%s"' % (cm.group(1), mp[k])
            return cm.group(0)

        return re.sub(r'(fill|stroke)="(#[0-9a-fA-F]{3,6})"', col, tag)

    return re.sub(r'</g>|<[^>]+>', tag_sub, svg)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('name', nargs='?')
    ap.add_argument('--from', dest='src', help='closest existing character')
    ap.add_argument('--title')
    ap.add_argument('--list', action='store_true', help='list characters and their colour roles')
    ap.add_argument('--map', action='append', default=[], help='#old=#new exact recolour (repeatable)')
    ap.add_argument('--force', action='store_true', help='overwrite an existing character of that name')
    for k in ROLE_KEYS:
        ap.add_argument('--' + k)
    a = ap.parse_args()

    roles = json.load(open(ROLES_PATH, encoding='utf-8'))
    names = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(CHAR_DIR, '*.svg')))

    if a.list:
        for n in names:
            print('%-14s roles: %s' % (n, ', '.join(roles.get(n, {}).keys()) or '(none, only --map works)'))
        return
    if not a.name or not a.src:
        sys.exit('need NEW_NAME and --from CLOSEST (see --list)')
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.name):
        sys.exit('name must be lowercase letters, digits and hyphens')
    if a.src not in names:
        sys.exit('unknown --from %r. Available: %s' % (a.src, ', '.join(names)))
    dst = os.path.join(CHAR_DIR, a.name + '.svg')
    if os.path.exists(dst) and not a.force:
        sys.exit('%s already exists (use --force to overwrite)' % a.name)

    src_roles = roles.get(a.src, {})
    rules, new_roles = [], json.loads(json.dumps(src_roles))
    mapping = {}
    for item in a.map:
        if '=' not in item:
            sys.exit('--map needs #old=#new')
        o, n = item.split('=', 1)
        mapping[hex6(o)] = hex6(n)
    if mapping:
        rules.append((mapping, None))
    for k in ROLE_KEYS:
        target = getattr(a, k)
        if not target:
            continue
        role = src_roles.get(k)
        if not role:
            sys.exit('%s has no %r role (it has: %s)' % (a.src, k, ', '.join(src_roles) or 'none'))
        target = hex6(target)
        mp = {hex6(h): shade(h, role['c'][0], target) for h in role['c']}
        rules.append((mp, role.get('parts')))
        # the new character's own role colours are the baked ones
        new_roles[k]['c'] = [mp[hex6(h)] for h in role['c']]

    svg = open(os.path.join(CHAR_DIR, a.src + '.svg'), encoding='utf-8').read()
    svg = recolor(svg, rules)
    # rename ids: "<src>-front-..." -> "<new>-front-..."
    svg = re.sub(r'id="%s-(front|side|back3|back)' % re.escape(a.src), r'id="%s-\1' % a.name, svg)
    title = a.title or a.name.replace('-', ' ')
    svg = re.sub(r'<title>.*?</title>', '<title>%s</title>' % title.replace('&', '&amp;'), svg, count=1, flags=re.S)
    open(dst, 'w', encoding='utf-8').write(svg)

    if new_roles:
        roles[a.name] = new_roles
        with open(ROLES_PATH, 'w', encoding='utf-8') as f:
            json.dump(roles, f, ensure_ascii=False, indent=2)
            f.write('\n')
    subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'build_chars.py')])
    print('created %s from %s. Use {...CAST[\'%s\']}' % (a.name, a.src, a.name))


if __name__ == '__main__':
    main()
