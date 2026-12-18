"""Ícono y pantalla de arranque del .apk, a partir de los íconos de la PWA.

Uso: python scripts/iconos-apk.py  (desde apps/web). Reescribe los PNG que
`cap add android` dejó con el logo de Capacitor.
"""
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parent.parent
RES = WEB / 'android/app/src/main/res'
FONDO = (0x10, 0x0C, 0x08, 255)

icono = Image.open(WEB / 'public/icons/icon-512.png').convert('RGBA')
mascara = Image.open(WEB / 'public/icons/icon-maskable.png').convert('RGBA')

# Ícono clásico (48 dp) y frente del ícono adaptable (108 dp).
for carpeta, escala in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    lado = round(48 * escala)
    for nombre in ('ic_launcher.png', 'ic_launcher_round.png'):
        icono.resize((lado, lado), Image.LANCZOS).save(RES / f'mipmap-{carpeta}' / nombre)
    frente = round(108 * escala)
    mascara.resize((frente, frente), Image.LANCZOS).save(RES / f'mipmap-{carpeta}' / 'ic_launcher_foreground.png')

# Arranque: el escudo centrado sobre el color de fondo de la app.
for splash in RES.glob('drawable*/splash.png'):
    ancho, alto = Image.open(splash).size
    lienzo = Image.new('RGBA', (ancho, alto), FONDO)
    lado = min(ancho, alto) // 3
    chico = icono.resize((lado, lado), Image.LANCZOS)
    lienzo.alpha_composite(chico, ((ancho - lado) // 2, (alto - lado) // 2))
    lienzo.convert('RGB').save(splash)

(RES / 'values/ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    '    <color name="ic_launcher_background">#100C08</color>\n</resources>\n',
    encoding='utf-8',
)
print('iconos-apk: listo')
