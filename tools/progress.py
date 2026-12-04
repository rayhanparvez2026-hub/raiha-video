#!/usr/bin/env python3
"""progress.py <job> stage "<Label>" | detail "<text>" | done | clear
Writes the live progress of a video job to status/<job>.json on the `progress` branch (not main), so Raiha AI can show
a checklist. It never fails the build: every error is swallowed."""
import base64, datetime, json, os, sys, urllib.request, urllib.error
LABELS = ["Preparing tools", "Reading your MP3 and SRT", "Writing and checking scenes", "Rendering video", "Uploading video"]
try:
    job, cmd = sys.argv[1], sys.argv[2]
    arg = sys.argv[3] if len(sys.argv) > 3 else ''
    repo = os.environ.get('GITHUB_REPOSITORY', 'rayhanparvez2026-hub/raiha-video')
    tok = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN') or ''
    local = f'/tmp/progress_{job}.json'
    now = lambda: datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    st = json.load(open(local)) if os.path.exists(local) else {'stages': [{'l': l, 's': 'wait'} for l in LABELS], 'd': ''}

    def api(method, path, body=None):
        req = urllib.request.Request(f'https://api.github.com/repos/{repo}{path}', method=method,
                                     data=json.dumps(body).encode() if body is not None else None,
                                     headers={'authorization': 'Bearer ' + tok, 'accept': 'application/vnd.github+json',
                                              'user-agent': 'raiha-progress', 'x-github-api-version': '2022-11-28'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.status, json.loads(r.read() or b'{}')
        except urllib.error.HTTPError as e:
            try: return e.code, json.loads(e.read() or b'{}')
            except Exception: return e.code, {}

    def ensure_branch():
        c, _ = api('GET', '/git/ref/heads/progress')
        if c == 200: return
        c, d = api('GET', '/git/ref/heads/main')
        if c == 200: api('POST', '/git/refs', {'ref': 'refs/heads/progress', 'sha': d['object']['sha']})

    def sha_of(path):
        c, d = api('GET', f'/contents/{path}?ref=progress')
        return d.get('sha') if c == 200 else None

    def push(delete=False):
        path = f'status/{job}.json'
        ensure_branch()
        for _ in range(3):
            sha = sha_of(path)
            if delete:
                if not sha: return
                c, _ = api('DELETE', f'/contents/{path}', {'message': 'progress clear', 'sha': sha, 'branch': 'progress'})
            else:
                body = {'message': 'progress', 'branch': 'progress', 'content': base64.b64encode(json.dumps(st, ensure_ascii=False).encode()).decode()}
                if sha: body['sha'] = sha
                c, _ = api('PUT', f'/contents/{path}', body)
            if c in (200, 201): return

    def close_running():
        for s in st['stages']:
            if s['s'] == 'run': s['s'] = 'done'; s['e'] = now()

    if cmd == 'stage':
        close_running(); st['d'] = ''
        hit = False
        for s in st['stages']:
            if s['l'] == arg: s['s'] = 'run'; s['a'] = now(); hit = True
            elif not hit and s['s'] == 'wait': s['s'] = 'done'; s.setdefault('a', now()); s['e'] = now()
    elif cmd == 'detail':
        if st.get('d') == arg: sys.exit(0)
        st['d'] = arg
    elif cmd == 'done':
        close_running(); st['d'] = ''
    elif cmd == 'clear':
        push(delete=True); sys.exit(0)
    json.dump(st, open(local, 'w'), ensure_ascii=False)
    push()
except SystemExit:
    raise
except Exception as ex:
    print('progress skipped:', str(ex)[:120])
