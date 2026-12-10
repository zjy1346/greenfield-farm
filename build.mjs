import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [html, css, game, ui, guide, journal, cookbook, songs, map, audio, renderer, ...fonts] = await Promise.all([
  read('./src/page.html'),
  read('./src/style.css'),
  read('./src/game.js'),
  read('./src/ui.js'),
  read('./src/field-guide.js'),
  read('./src/valley-journal.js'),
  read('./src/valley-recipes.js'),
  read('./src/valley-songs.js'),
  read('./src/valley-map.js'),
  read('./src/valley-audio.js'),
  build({
    entryPoints: ['src/world.js'],
    bundle: true,
    minify: true,
    legalComments: 'inline',
    format: 'iife',
    globalName: 'EmberWorld',
    write: false,
    target: 'es2022',
  }),
  ...[['fraunces', 'Fraunces'], ['dm-sans', 'DM Sans']].map(async ([slug, family]) => {
    const path = `./node_modules/@fontsource-variable/${slug}`;
    const [font, license] = await Promise.all([
      readFile(new URL(`${path}/files/${slug}-latin-wght-normal.woff2`, import.meta.url)),
      read(`${path}/LICENSE`),
    ]);
    return `/* ${license.trim()} */\n@font-face{font-family:"${family}";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")}`;
  }),
]);
const inline = (source) => `<script>\n${source.replace(/<\/script/gi, '<\\/script')}\n</script>`;
const threeLicense = await read('./node_modules/three/LICENSE');
const engine = renderer.outputFiles[0].text.replace(/[ \t]+(?=\r?$)/gm, '');
const page = html
  .replace('<!-- STYLE -->', () => `<style>\n${fonts.join('\n')}\n${css}\n</style>`)
  .replace('<!-- GAME -->', () => inline(game))
  .replace('<!-- WORLD -->', () => inline(`/*\n${threeLicense.trim()}\n*/\n${engine}`))
  .replace('<!-- UI -->', () => inline(ui + '\n' + guide + '\n' + journal + '\n' + cookbook + '\n' + songs + '\n' + map + '\n' + audio));
await writeFile(new URL('./game/index.html', import.meta.url), page);
console.log(`Built offline game/index.html (${Buffer.byteLength(page).toLocaleString('en-US')} bytes)`);
