"""Build only generated assets. Run at the root with the active Python environment."""
from pathlib import Path
import os,sys,subprocess
target=Path('dist/study/hero')
target.mkdir(parents=True,exist_ok=True)
os.environ.update(OPENBLAS_NUM_THREADS='1',VTK_SMP_MAX_THREADS='2')
def run(*args):subprocess.run([sys.executable,'-B',*args],check=True)
run('tools/sculpt/build.py','--draft',target/'shelby.glb')
run('tools/bake_mantle.py',target/'mantle-volume.webp')
