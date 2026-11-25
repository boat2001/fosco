// Keep the public live preview on port 4000 and run the API behind it.
process.env.PORT ??= '4001';

await import('../server/src/index.js');
