// Feature flags via environment. Re-enable the playground with:
//   jokku config:set bloodbank PLAYGROUND_ENABLED=1
export const playgroundEnabled = process.env.PLAYGROUND_ENABLED === '1';
