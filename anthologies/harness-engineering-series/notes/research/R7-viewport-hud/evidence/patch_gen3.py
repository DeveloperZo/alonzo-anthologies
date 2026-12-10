import os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_frames.py")
s = open(P, encoding="utf-8").read()
a = '. Item = a Factory job whose check passed. Tokens = prompt'
assert a in s
s = s.replace(a, '. Item = a Factory job whose check passed.</text><text x="60" y="872" font-size="15" fill="#6b7c93">Tokens = prompt')
s = s.replace('<text x="60" y="862" font-size="15"', '<text x="60" y="850" font-size="15"')
s = s.replace('<text x="60" y="886" font-size="15" font-weight="700"', '<text x="60" y="894" font-size="15" font-weight="700"')
open(P, "w", encoding="utf-8").write(s); print("patched")
