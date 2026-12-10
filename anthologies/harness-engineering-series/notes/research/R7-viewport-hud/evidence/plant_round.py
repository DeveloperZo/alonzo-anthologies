"""Builds a committee round packet with one planted defect. Usage: python plant_round.py round1 F1-busy OLD NEW MARKER DESCRIPTION"""
import sys, os, shutil, glob, json, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
rnd, f, old, new, marker, desc = sys.argv[1:7]
d = os.path.join(R, "committee", rnd)
for s in ("packet/frames", "packet_c3", "verdicts"): os.makedirs(os.path.join(d, s), exist_ok=True)
for p in glob.glob(os.path.join(R, "frames", "F*.html")) + glob.glob(os.path.join(R, "frames", "F*.png")): shutil.copy(p, os.path.join(d, "packet", "frames"))
for n in ("frames/numbers.json", "CONCEPT.md", "research.md"): shutil.copy(os.path.join(R, n), os.path.join(d, "packet"))
hp = os.path.join(d, "packet", "frames", f + ".html")
h = open(hp, encoding="utf-8").read()
assert old in h, "no match"
open(hp, "w", encoding="utf-8").write(h.replace(old, new))
png = os.path.join(d, "packet", "frames", f + ".png")
subprocess.run([E, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1440,900", f"--screenshot={png}", "file:///" + hp.replace("\\", "/")], capture_output=True, timeout=60)
for p in glob.glob(os.path.join(d, "packet", "frames", "F*.png")): shutil.copy(p, os.path.join(d, "packet_c3"))
shutil.copy(os.path.join(R, "committee", "words.txt"), os.path.join(d, "packet_c3"))
json.dump({"id": rnd, "marker": marker, "description": desc}, open(os.path.join(d, "seeded.json"), "w"))
print(rnd, "planted", marker, os.path.getsize(png))
