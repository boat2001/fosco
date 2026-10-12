// Local server: `npm run dev` / `npm start`. On Vercel, api/index.js imports app.js instead.
import 'dotenv/config';

const { default: app } = await import('./app.js');
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`FOSCO server listening on http://localhost:${PORT}`);
});
