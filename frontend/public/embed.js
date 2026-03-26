(function () {
  var id = 'pool-visualiser';
  var root = document.getElementById(id);
  if (!root) {
    root = document.createElement('div');
    root.id = id;
    document.body.appendChild(root);
  }
  var base = document.currentScript.src.replace(/\/embed\.js.*$/, '');
  window.__POOL_VISUALISER_API__ = base;
  var script = document.createElement('script');
  script.type = 'module';
  script.crossOrigin = 'anonymous';
  script.src = /localhost|127\.0\.0\.1/.test(base) ? base + '/src/main.jsx' : base + '/assets/index.js';
  document.head.appendChild(script);
})();
