const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  crypto: require.resolve('crypto-browserify'),
  stream: require.resolve('readable-stream'),
  events: require.resolve('events'),
  url: require.resolve('url'),
  path: require.resolve('path-browserify'),
  querystring: require.resolve('querystring-es3'),
  http: require.resolve('http-browserify'),
  https: require.resolve('https-browserify'),
  os: require.resolve('os-browserify/browser'),
  vm: require.resolve('vm-browserify'),
  tty: require.resolve('tty-browserify'),
  zlib: require.resolve('browserify-zlib'),
  domain: require.resolve('domain-browser'),
  string_decoder: require.resolve('string_decoder'),
  util: require.resolve('util'),
  assert: require.resolve('assert'),
  punycode: require.resolve('punycode'),
  buffer: require.resolve('buffer'),
}

module.exports = config
