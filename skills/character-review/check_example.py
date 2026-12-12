"""Read the numeric fixture. The original reference images stay with the artist."""
from pathlib import Path
import json
data=json.loads((Path(__file__).resolve().parents[2]/'review/v7/fit.json').read_text())
topology=data['mantleTopology']
assert topology['connectedComponents']==1
assert not any(topology[k] for k in ['openEdges','nonmanifoldEdges','degenerateTriangles'])
assert topology['weldedVertices']-topology['edges']+topology['triangles']==2
for view,report in data['referenceFit']['views'].items():
    a=report['heightNormalizedContourOverlap']
    w=report['fullWidthOverHeight']
    assert 0 <= a['v6'] < a['v7'] <= 1
    print(f"{view:10}   overlap {a['v6']:.1%} -> {a['v7']:.1%}   width/height {w['v7']:.3f}   reference {w['watercolor']:.3f}")
