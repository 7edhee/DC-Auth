import { createApiApp } from '../server/createApp';

const app = createApiApp();

export const config = {
  api: {
    bodyParser: false,
  },
};

export default app;
