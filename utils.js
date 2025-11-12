/**
 * @typedef {Object} GaussianResponse - 2-dimensional Gaussian distribution response
 * @property {Number} z0 - Random x value
 * @property {Number} z1 - Random y value
 */

/**
 * Source: https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform
 *
 * @param {Number} mu - offset to median
 * @param {Number} sigma - standard deviation range
 * @returns {GaussianResponse} 2-dimensional Gaussian distribution
 */
function randGaussDistro(mu, sigma) {
  let u1 = Math.random();
  let u2 = Math.random();
  const theta = Math.PI * 2 * u2;

  let mag = sigma * Math.sqrt(-2.0 * Math.log(u1));
  let z0 = mag * Math.cos(theta) + mu;
  let z1 = mag * Math.sin(theta) + mu;

  return { z0, z1 };
}