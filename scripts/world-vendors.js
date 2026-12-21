/* global hexo */
'use strict';

// Serve the scripts needed for first paint and navigation from the site itself.
const fs = require('node:fs');
const files = {
  anime: 'animejs/lib/anime.min.js',
  lazyload: 'lozad/dist/lozad.min.js',
  welcome: 'sweetalert/dist/sweetalert.min.js',
  local_search: 'hexo-generator-searchdb/dist/search.js'
};
const routes = Object.entries(files).map(([name, file]) => {
  const version = require(file.split('/')[0] + '/package.json').version;
  return { name, path: `js/vendor/${name}-${version}.js`, data: () => fs.createReadStream(require.resolve(file)) };
});
hexo.extend.generator.register('world-vendors', () => routes);
hexo.extend.helper.register('world_vendor', function(name) {
  const local = routes.find(route => route.name === name);
  return local ? `<script src="${this.url_for(local.path)}"></script>` : this.next_vendors(name);
});
