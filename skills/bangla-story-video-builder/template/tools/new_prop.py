#!/usr/bin/env python3
"""Add a NEW scenery piece / prop / background to src/props.tsx.

Use it when the narration needs a place or object the library does not have yet
(e.g. a mosque, a boat, a bridge, a hospital room, a rice field, a bus). First check
src/props.tsx and src/kit.tsx: reuse or combine existing pieces when possible.

    python3 tools/new_prop.py --list
    python3 tools/new_prop.py Nouka --kind prop --desc "village boat on water"
    python3 tools/new_prop.py MosjidNight --kind background --desc "village mosque at night"

It appends a ready-to-fill React/SVG component stub below the ADDED PIECES marker, using the same
conventions as the rest of the library, then prints how to use it. Fill in the SVG by hand (flat
vector shapes, palette colours, outline OL), then render a still to check it.

  prop        -> <Name x y s f?>: x = centre, y = GROUND line, s = scale. For one object.
  background  -> <Name f?>: fills the whole 540 x 960 canvas (sky + ground + the main objects).
  effect      -> <Name f>: a mood overlay (flash, darkness, glow...) appended to src/fx.tsx, drawn last in a scene.

Name: PascalCase letters/digits (e.g. Nouka, MosjidNight).
"""
import argparse, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'src', 'props.tsx')
FX_PATH = os.path.join(ROOT, 'src', 'fx.tsx')
MARK = 'ADDED PIECES'
FX_MARK = 'ADDED EFFECTS'

PROP = '''
/** {desc} (added with new_prop.py). x = centre, y = ground line, s = scale. */
export const {name}: React.FC<{{ x: number; y: number; s?: number; f?: number }}> = ({{ x, y, s = 1, f = 0 }}) => (
  <g transform={{`translate(${{x}},${{y}}) scale(${{s}})`}}>
    <ellipse cy={{2}} rx={{50}} ry={{8}} fill="#000" opacity={{0.25}} />
    {{/* TODO: draw {desc} with flat shapes, y = 0 is the ground, negative y goes up; use OL for outlines; use f for light motion */}}
    <rect x={{-30}} y={{-60}} width={{60}} height={{60}} fill="#8a8478" stroke={{OL}} strokeWidth={{3}} />
  </g>
);
'''

BG = '''
/** {desc} (added with new_prop.py). Full 540 x 960 background. */
export const {name}: React.FC<{{ f?: number }}> = ({{ f = 0 }}) => (
  <>
    <Sky kind="night" f={{f}} />
    {{/* TODO: far objects here (trees, buildings), then Ground, then near objects, then <Fog/> if wanted */}}
    <Ground />
  </>
);
'''


FX = '''
/** {desc} (added with new_prop.py). Overlay effect: drawn last inside <Stage>, timed with f. */
export const {name}: React.FC<{{ f: number; from?: number; to?: number }}> = ({{ f, from = 0, to = 1e9 }}) => {{
  if (f < from || f > to) return null;
  return (
    <g pointerEvents="none">
      {{/* TODO: draw {desc}; use clamp01((f - from) / n) for fades; keep it SVG only */}}
    </g>
  );
}};
'''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('name', nargs='?')
    ap.add_argument('--kind', choices=['prop', 'background', 'effect'], default='prop')
    ap.add_argument('--desc', default='new piece')
    ap.add_argument('--list', action='store_true')
    a = ap.parse_args()
    src = open(PATH, encoding='utf-8').read()
    fxsrc = open(FX_PATH, encoding='utf-8').read()
    existing = re.findall(r'^export const (\w+)\b', src + fxsrc, flags=re.M)
    if a.list:
        print(', '.join(existing))
        return
    if not a.name:
        sys.exit('need a Name (see --list for what exists)')
    if not re.fullmatch(r'[A-Z][A-Za-z0-9]*', a.name):
        sys.exit('Name must be PascalCase letters/digits, e.g. Nouka')
    if a.name in existing:
        sys.exit('%s already exists in props.tsx' % a.name)
    stub = {'prop': PROP, 'background': BG, 'effect': FX}[a.kind].format(name=a.name, desc=a.desc.replace('*/', ''))
    target, mark = (FX_PATH, FX_MARK) if a.kind == 'effect' else (PATH, MARK)
    if mark not in open(target, encoding='utf-8').read():
        sys.exit('marker "%s" not found in %s' % (mark, os.path.basename(target)))
    with open(target, 'a', encoding='utf-8') as f:
        f.write(stub)
    if a.kind == 'effect':
        print('added %s (effect) to src/fx.tsx. Fill it in, then in scenes.tsx: import * as X from \'./fx\'; ... <X.%s f={f} from={..} to={..} />' % (a.name, a.name))
        return
    use = '<%s x={270} y={600} s={1} f={f} />' % a.name if a.kind == 'prop' else '<%s f={f} />' % a.name
    print('added %s (%s) to src/props.tsx. Fill in the SVG, then in scenes.tsx:\n  import * as P from \'./props\';  ...  %s' % (a.name, a.kind, use.replace('<', '<P.', 1)))


if __name__ == '__main__':
    main()
