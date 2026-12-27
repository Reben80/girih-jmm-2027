"""Build index.html, one file that works without internet. Usage: pip install qrcode; python build.py"""
import base64, json, pathlib, re
import qrcode, qrcode.image.svg

here = pathlib.Path(__file__).parent
src = here / 'src'
read = lambda name: (src / name).read_text()

css = re.sub(r'url\((fonts/[^)]+)\)',
             lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((src / m[1]).read_bytes()).decode() + ')',
             read('deck.css'))
art = ''.join(p.read_text().replace('<svg xmlns="http://www.w3.org/2000/svg"', f'<symbol id="art-{p.stem}"').replace('</svg>', '</symbol>')
              for p in sorted((src / 'art').glob('*.svg')))
code = qrcode.make('https://reben80.github.io/girih-circuit/', image_factory=qrcode.image.svg.SvgPathImage, border=0).to_string(encoding='unicode')
code = re.sub(r'width="[^"]*" height="[^"]*"', 'style="width:100%;display:block"', code)
photos = {p.stem: 'data:image/jpeg;base64,' + base64.b64encode(p.read_bytes()).decode() for p in sorted((src / 'photos').glob('*.jpg'))}
slides = read('slides.html').replace('<div data-qr', '<div').replace('border-radius:14px"></div>', f'border-radius:14px">{code}</div>')
(here / 'index.html').write_text(f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Can every ring of decagons be filled?</title>
<style>{css}aside {{ display: none; }}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">{art}</svg>
<div id="stage">{slides}</div>
<script>
const DATA = {read('data.json')};
const PATTERN = {read('pattern.json')};
const PHOTOS = {json.dumps(photos)};
{read('figures.js')}
{read('deck.js')}
</script>
</body>
</html>
''')
