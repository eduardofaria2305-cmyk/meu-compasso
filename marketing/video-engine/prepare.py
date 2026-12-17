"""Prepara as capturas para o motor de vídeo: corta excesso lateral, gera a barra de navegação,
renderiza as páginas do PDF de exemplo e escreve manifest.js. Rode a partir desta pasta."""
import glob, json, os, subprocess
from PIL import Image

os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('nav', exist_ok=True)
pdf = os.path.join('..', '..', 'docs', 'relatorio-exemplo.pdf')
if os.path.exists(pdf):
    subprocess.run(['pdftoppm', '-png', '-r', '120', pdf, 'shots/pdf'], check=True)
m = {}
for f in sorted(glob.glob('shots/*.png')):
    im = Image.open(f).convert('RGB'); n = os.path.basename(f)[:-4]
    if not n.startswith('pdf') and n != 'cartao' and im.width > 1170:
        im = im.crop((0, 0, 1170, im.height)); im.save(f)
    m[n] = {'w': im.width, 'h': im.height, 'c': '#%02x%02x%02x' % im.getpixel((6, 6))}
    if n.endswith('-top') and im.height == 1992:
        im.crop((0, 1779, 1170, 1992)).save(f'nav/{n[:-4]}.png')
        m[n]['plus'] = '#%02x%02x%02x' % im.getpixel((175 * 3, 600 * 3))
open('manifest.js', 'w').write('window.M=' + json.dumps(m) + ';')
print(len(m), 'imagens')
