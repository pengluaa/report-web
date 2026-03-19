const { src, dest, series, watch, parallel } = require('gulp');
const babel = require('gulp-babel');
const uglify = require('gulp-uglify');
const rename = require("gulp-rename");
const clean = require("gulp-clean");
const browserify = require("browserify");
const babelify = require("babelify");
const source = require("vinyl-source-stream");
const buffer = require("vinyl-buffer");
const browserSync = require("browser-sync").create();

function openServer() {
  browserSync.init({
    open: false,
    port: "9996",
    debug: true,
    server: {
      baseDir: "./"
    }
  });
}
function cleanTask() {
  return src("dist", { allowEmpty: true })
    .pipe(clean({
      force: true
    }))
}

function buildTask() {
  console.log('----需要清除[fingerprintjs-filters]DOM blocker数据----');
  return browserify({
    entries: ["./src/index.js"],
    debug: false,
    transform: [
      babelify.configure({ presets: ['@babel/preset-env'] }),
    ],
  })
    .bundle()
    .pipe(source('index.js'))
    .pipe(buffer())
    .pipe(uglify())
    .pipe(rename({
      basename: "bazReport",
      extname: ".min.js"
    }))
    .pipe(dest('dist'))
}

function watchFile() {
  // 监听src js
  watch(['src/*.js', 'src/**/*.js' ], { delay: 250 }, function (cb) {
    buildTask();
    cb();
  });

  // 监听dist js
  watch('dist/*.js', function (cb) {
    browserSync.reload();
    cb();
  });
}


// clear
const cleanFolder = parallel(cleanTask);
// dev
const dev = parallel(openServer, watchFile, buildTask);
// build
const build = series(cleanTask, buildTask);

module.exports = {
  clean: cleanFolder,
  dev,
  build
}
