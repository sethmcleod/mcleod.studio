/* eslint-disable no-var */

var fs, loadGruntTasks, stamp, slice = [].slice;
var spawn = require('child_process').spawnSync;

fs = require('fs');

loadGruntTasks = require('load-grunt-tasks');

// for cache-busting files with a query param
stamp = new Date().getTime();

module.exports = function(grunt) {
  loadGruntTasks(grunt);

  grunt.initConfig({
    branch: spawn('git', ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.toString().trim(),
    user: spawn('whoami').stdout.toString().trim(),
    aws: grunt.file.readJSON('credentials.json'),

    // By default this processes all .pug files from/to the root directory
    // To keep a specific directory structure, you'll need to tweak the files config
    // https://gruntjs.com/configuring-tasks#building-the-files-object-dynamically
    pug: {
      dist: {
        options: {
          data: function() {
            return {
              stamp: stamp,
              dev: false,
            };
          },
        },
        files: [
          {
            cwd: 'app/views',
            src: ['*.pug'],
            dest: '.tmp/',
            ext: '.html',
            expand: true,
          },
        ],
      },
      dev: {
        options: {
          data: function() {
            return {
              stamp: stamp,
              dev: true,
            };
          },
        },
        files: [
          {
            cwd: 'app/views',
            src: ['*.pug'],
            dest: '.tmp/',
            ext: '.html',
            expand: true,
          },
        ],
      },
    },

    sass: {
      dist: {
        files: {
          '.tmp/styles/bootstrap.css': 'app/styles/bootstrap/bootstrap.scss',
          '.tmp/styles/app.css': 'app/styles/app.scss',
        },
      },
    },

    copy: {
      media: {
        files: [
          {
            expand: true,
            cwd: 'app',
            src: ['media/**/*'],
            dest: '.tmp/',
          },
        ],
      },
      jquery: {
        files: [
          {
            expand: true,
            cwd: 'app',
            src: ['app/bower_components/jquery/dist/jquery.slim.min.js'],
            dest: '.tmp/scripts/jquery.slim.min.js',
          },
        ],
      },
      dist: {
        files: [
          {
            expand: true,
            cwd: '.tmp',
            src: '**/*',
            dest: 'dist/',
          }, {
            expand: true,
            cwd: 'app',
            src: ['robots.txt', 'favicon.ico'],
            dest: 'dist/',
          }, {
            expand: true,
            cwd: 'app/redirects',
            src: '*',
            dest: 'dist/',
          },
        ],
      },
    },

    postcss: {
      base: {
        options: {
          map: true,
          processors: [
            require('pixrem')(),
            require('postcss-nested')(),
            require('autoprefixer')({
              browsers: 'last 3 versions',
            }),
            require('cssnano')(),
          ],
        },
        dist: {
          src: '.tmp/styles/base.css',
        },
      },
      app: {
        options: {
          map: true,
          processors: [
            require('pixrem')(),
            require('postcss-nested')(),
            require('autoprefixer')({
              browsers: 'last 3 versions',
            }),
            require('cssnano')(),
          ],
        },
        dist: {
          src: '.tmp/styles/app.css',
        },
      },
    },

    babel: {
      options: {
        sourceMap: true,
        presets: ['latest', 'stage-0'],
      },
      dist: {
        files: {
          '.tmp/scripts/main.min.js': 'app/scripts/main.js',
        },
      },
    },

    uglify: {
      dist: {
        files: {
          '.tmp/scripts/main.min.js': '.tmp/scripts/main.min.js',
        },
      },
    },

    htmlmin: {
      dist: {
        options: {
          removeComments: true,
          collapseWhitespace: true,
          conservativeCollapse: true,
          minifyJS: true,
          minifyCSS: true,
        },
        files: [
          {
            expand: true,
            cwd: '.tmp',
            src: '**/*.html',
            dest: '.tmp',
            rename: function(dest, src) {
              return dest + '/' + (src.replace('.html', ''));
            },
          },
        ],
      },
    },

    open: {
      build: {
        path: 'http://localhost:9001',
        options: {
          delay: 1000,
        },
      },
    },

    'http-server': {
      dev: {
        root: __dirname + '/.tmp',
        ext: 'html',
        port: 9001,
        contentType: 'text/html',
        runInBackground: true,
      },
    },

    watch: {
      options: {
        livereload: true,
      },
      pug: {
        files: 'app/views/**/*.pug',
        tasks: ['pug:dev', 'htmlmin'],
      },
      sass: {
        files: 'app/styles/**/*.scss',
        tasks: ['sass', 'postcss'],
      },
      babel: {
        files: 'app/scripts/**/*.js',
        tasks: ['babel'],
      },
      copy: {
        files: 'media/**/*',
        tasks: ['copy:media'],
      },
    },

    clean: {
      dist: ['dist/*', '.tmp/*'],
    },

    checkDependencies: {
      bower: {
        options: {
          packageManager: 'bower',
          install: true,
          continueAfterInstall: true,
        },
      },
      npm: {
        options: {
          packageManager: 'npm',
          install: true,
          continueAfterInstall: true,
        },
      },
    },

    s3: {
      options: {
        accessKeyId: '<%= aws.accessKeyId %>',
        secretAccessKey: '<%= aws.secretAccessKey %>',
        // If you see the following error, you may have the wrong region defined:
        // Warning: getFileList:fetchObjects:S3.listObjects: The bucket you are
        // attempting to access must be addressed using the specified endpoint.
        region: 'us-east-1',
        bucket: 'mcleod.studio',
        overwrite: true,
        cache: false,
        gzip: true,
        concurrency: 50,
        access: 'public-read',
        mimeDefault: 'text/html',
      },
      staging: {
        bucket: 'mcleod.staging',
        cwd: 'dist/',
        src: '**',
      },
      prod: {
        cwd: 'dist/',
        src: '**',
      },
    },

    cloudfront: {
      prod: {
        options: {
          distributionId: 'E3IWSYFKOY6NJU',
          invalidations: ['/*'],
        },
      },
    },

    slack: {
      options: {
        webhook: "https://hooks.slack.com/services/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",
        channel: '#dev-ops',
        username: 'deploy-bot',
        icon_url: 'https://avatars0.githubusercontent.com/u/25093199'
      },
      prod: {
        text: "*<%= user %>* deployed *<%= branch %>* to *production*: http://mcleod.studio.s3-website-us-east-1.amazonaws.com"
      },
      staging: {
        text: "*<%= user %>* deployed *<%= branch %>* to *staging*: http://mcleod.staging.s3-website-us-east-1.amazonaws.com"
      },
    },
  });

  grunt.registerTask('check', ['checkDependencies']);
  grunt.registerTask('build', ['pug:dist', 'htmlmin', 'sass', 'postcss', 'copy:media', 'copy:jquery', 'babel', 'uglify', 'copy:dist']);
  grunt.registerTask('build:dev', ['pug:dev', 'htmlmin', 'sass', 'postcss', 'copy:media', 'copy:jquery', 'babel']);
  grunt.registerTask('deploy', ['check', 'build', 's3:prod', 'cloudfront:prod', 'slack:prod']);
  grunt.registerTask('deploy:staging', ['check', 'build', 's3:staging', 'slack:staging']);
  grunt.registerTask('serve', ['check', 'clean', 'build:dev', 'open', 'http-server', 'watch']);
  grunt.registerTask('default', ['serve']);
};
