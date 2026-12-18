import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  try {
    await connectDB();
    const app = createApp();

    app.listen(env.port, () => {
      console.log(`Express server running at http://localhost:${env.port}`);
      console.log(`CORS allowed origin: ${env.frontendUrl}`);
    });
  } catch (error) {
    console.error('Failed to start backend server:', error);
    process.exit(1);
  }
}

bootstrap();
