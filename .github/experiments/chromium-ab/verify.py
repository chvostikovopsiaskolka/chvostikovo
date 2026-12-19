from collections import Counter
import json
from pathlib import Path
import sys

root = Path(sys.argv[1])
digest = 'de7b622484ce2aa9ee1ce6eb62cb3aa92e7b719630113a2a1d5e6aca6ca6e879'
spec = {'whole': ('A', ['prefix', 'body']), 'prefix': ('B', ['prefix']),
        'body': ('B', ['body']), 'webkit': ('A', [])}
seconds, reports, issues = {}, {}, []
for phase, (arm, markers) in spec.items():
    p = root / arm
    try:
        if (root / f'artifact-{phase}.sha256').read_text().split()[0] != digest:
            raise ValueError('artifact checksum does not match the baseline')
        name, code, sec = (p / (phase + '.status')).read_text().split()
        if name != phase or int(sec) < 1:
            raise ValueError('invalid phase receipt')
        seconds[phase] = int(sec)
        print(f'{phase}: {sec}s (exit {code})')
        if code != '0':
            raise ValueError(f'browser exited {code}')
        logged = (p / (phase + '.log')).read_text().splitlines()
        observed = [line for line in logged if line.startswith('QA_SPLIT_PHASE ')]
        if observed != ['QA_SPLIT_PHASE ' + m + ' PASS' for m in markers]:
            raise ValueError('absent or out-of-order phase markers')
        rows = json.loads((p / phase / 'results.json').read_text())['results']
        if not isinstance(rows, list) or not rows or any(row['status'] != 'PASS' for row in rows):
            raise ValueError('missing or non-passing results')
        reports[phase] = Counter(json.dumps(row, sort_keys=True) for row in rows)
    except (OSError, ValueError, TypeError, KeyError, IndexError) as error:
        issues.append(phase + ': ' + str(error))
if not issues and reports['whole'] != reports['prefix'] + reports['body']:
    issues.append('Chromium reported-check multiset mismatch')
if issues:
    print('NO COMPARISON: ' + '; '.join(issues))
    sys.exit(1)
a = max(seconds['whole'], seconds['webkit'])
b = max(seconds['prefix'], seconds['body'], seconds['webkit'])
print(f'Parity: {sum(reports["whole"].values())} Chromium reported checks, both phase markers; '
      f'{sum(reports["webkit"].values())} unchanged WebKit reported checks.')
print(f'Independent browser critical path, excluding setup and queue: whole {a}s; split {b}s.')
