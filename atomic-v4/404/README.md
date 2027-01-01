# The samosa 404

`public/404.html` is the page Vercel serves, with status 404, for any address that does not exist.
It loads `public/samosa/samosa.js`, which is built from `main.js` here. Without WebGL it falls back to a plain 404.

Rebuild after changing `main.js` (three is not a dependency of the site itself):

    npm i --no-save three esbuild
    npx esbuild 404/main.js --bundle --minify --format=esm --target=es2022 --outfile=public/samosa/samosa.js

`sam.py` makes the model (`samosa.bin`, `samosa.json`) and its skin in Blender's Python.
Pages the slips can point to are in `ROUTES` and `SLIPS` in `main.js`: add new pages there.
