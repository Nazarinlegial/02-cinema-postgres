import { validate } from './database';
const env = {
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USERNAME: 'user',
  DB_PASSWORD: 'test',
  DB_DATABASE: 'cinema',
};
it.each(Object.keys(env))('fails if %s is empty', (key) => {
  expect(() => validate({ ...env, [key]: '' })).toThrow(key);
});
it('converts ports to numbers', () => {
  expect(validate(env).DB_PORT).toBe(5432);
});
