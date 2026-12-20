"""Subset the three HRSD Gov faces to the characters the page uses, as WOFF2.

The full fonts are read from the v1-single-file tag (base64 inside its index.html), so the repository
carries only the subsets. Run it when `npm run build` reports a character the subset does not cover:

    uv run --no-project --with fonttools==4.69.1 --with brotli==1.2.1 python tools/fonts/subset.py [--full]

--full writes WOFF2 of the whole fonts (no subsetting); it exists to prove the WOFF2 step alone changes no pixel.
Every name record is kept, the Arabic-language copyright line (nameID 0, langID 0x0C01) included, and every
OpenType layout feature, so Arabic shaping and kerning are as before.
"""
import base64, hashlib, io, json, re, subprocess, sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / 'src' / 'fonts'
NAMES = {400: 'hrsd-gov-400', 600: 'hrsd-gov-600', 800: 'hrsd-gov-800'}


def originals():
    v1 = subprocess.run(['git', 'show', 'v1-single-file:index.html'], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8')
    found = re.findall(r'font-weight:(\d+);src:url\(data:font/otf;base64,([A-Za-z0-9+/=]+)\)', v1)
    assert sorted(int(w) for w, _ in found) == [400, 600, 800], 'expected three faces in v1'
    return {int(w): base64.b64decode(b) for w, b in found}


def main(full):
    chars = json.loads(subprocess.run(['node', str(ROOT / 'tools' / 'charset.mjs')], capture_output=True, check=True).stdout)
    coverage = {'source': 'v1-single-file:index.html', 'fonts': {}}
    for weight, raw in sorted(originals().items()):
        font = TTFont(io.BytesIO(raw))
        original = sorted(font.getBestCmap())
        if not full:
            o = subset.Options()
            o.layout_features = ['*']
            o.name_IDs = ['*']
            o.name_languages = ['*']
            o.name_legacy = True
            o.notdef_outline = True
            o.legacy_kern = True
            o.symbol_cmap = True
            o.prune_unicode_ranges = False
            s = subset.Subsetter(options=o)
            s.populate(unicodes=[c for c in chars if c in set(original)])
            s.subset(font)
        font.flavor = 'woff2'
        out = io.BytesIO()
        font.save(out)
        name = NAMES[weight] + '.woff2'
        (FONTS / name).write_bytes(out.getvalue())
        kept = TTFont(io.BytesIO(out.getvalue()))
        assert any(r.nameID == 0 and 'MhrfType' in r.toUnicode() for r in kept['name'].names), 'the copyright record was lost'
        coverage['fonts'][name] = {
            'weight': weight,
            'source_sha256': hashlib.sha256(raw).hexdigest(),
            'original': original,
            'subset': sorted(kept.getBestCmap()),
        }
        print(f'{name}: {len(raw):,} -> {len(out.getvalue()):,} bytes, {len(coverage["fonts"][name]["subset"])} of {len(original)} characters')
    (FONTS / 'coverage.json').write_text(json.dumps(coverage, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main('--full' in sys.argv)
