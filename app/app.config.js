// EXPO_PUBLIC_WHO=hers builds the second app; everything else comes from app.json.
module.exports = ({ config }) =>
  process.env.EXPO_PUBLIC_WHO === 'hers'
    ? { ...config, name: 'يومياتنا', slug: 'yawmi-hers', scheme: 'yawmihers', android: { ...config.android, package: 'dz.yawmi.hers' } }
    : config;
