# Duvan Nieves · Portafolio científico

🌐 **Sitio:** https://duvancho321.github.io

![Vista previa del sitio](assets/preview.png)

Portafolio bilingüe (ES/EN) sobre meteorología, machine learning y calidad del aire: investigación, publicaciones, trayectoria, proyectos y charlas. Sitio estático, sin build ni dependencias: HTML, CSS y JavaScript puros, servido por GitHub Pages.

*Bilingual (ES/EN) scientific portfolio on meteorology, machine learning and air quality. Static site, no build step, served by GitHub Pages.*

## Qué incluye

- **Hero** con mapa base y un flujo animado que reacciona al cursor (`canvas`; respeta `prefers-reduced-motion`). Al norte del ecuador las partículas se colorean como temperatura de brillo IR, con ciclones que giran en sentido antihorario; en el ecuador y al sur, como espesor óptico de aerosoles. El viento es sintético (alisios y oestes): es ilustrativo, no datos reales.
- **Ocho secciones:** perfil, líneas de investigación, publicaciones (filtrables por tema), trayectoria en línea de tiempo, proyectos, slides y charlas, docencia y comunidad, habilidades.
- **Español / English** y **tema oscuro / claro** con un clic (se recuerdan en el navegador).
- **Proyectos al día:** un GitHub Action lista cada día los repos públicos y actualiza la cuadrícula.

## Estructura

```
index.html                       Estructura de la página
css/style.css                    Tema, paleta y componentes
js/flow.js                       Mapa y animación de flujo del hero
js/main.js                       Render, filtros, idioma y tema
data/content.json                Todo el contenido (ES/EN): perfil, CV, publicaciones, slides…
data/projects.json               Repos públicos (lo genera el Action)
data/exclude.json                Repos que NO deben aparecer en la lista
data/world.json                  Contornos de países para el mapa del hero
assets/icons/                    Íconos de las redes enlazadas
.github/workflows/update-projects.yml   Actualización diaria de proyectos
assets/preview.png               Imagen de vista previa
```

## Cómo editar el contenido

Casi todo se cambia en `data/content.json` sin tocar HTML. Los textos con idioma llevan `{"es": "...", "en": "..."}`.

Para ocultar un repo de la lista de proyectos, agrega su nombre a `data/exclude.json`.

## Probarlo en local

```bash
python3 -m http.server 8000
```

Abre http://localhost:8000. Hace falta un servidor porque la página carga los JSON con `fetch` (no funciona abriendo `index.html` directo).

## Privacidad

La página solo muestra información que ya es pública: GitHub, ORCID, LinkedIn y Bluesky. No incluye correo ni datos de contacto personales. La lista automática se limita a repositorios **públicos** que no sean forks, y el trabajo privado aparece solo como capacidad, sin nombres ni enlaces.

## Créditos

Mapa base: [Natural Earth](https://www.naturalearthdata.com/) (dominio público), vía el paquete `world-atlas` (licencia ISC).

## Despliegue

GitHub Pages desde la rama `main`, carpeta raíz. El Action necesita permisos de escritura (Settings → Actions → General → *Read and write permissions*) para guardar `data/projects.json`.

---

© Duvan Nieves
