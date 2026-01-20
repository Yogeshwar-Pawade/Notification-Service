const dotenv = require('dotenv');
const { z } = require('zod');
const { DEFAULT_PORT, DEFAULT_NODE_ENV, DEFAULT_CORS_ORIGIN } = require('../constants');

dotenv.config();

const envSchema = z.object({
  nodeEnv: z.enum(['development', 'production', 'test']).default(DEFAULT_NODE_ENV),
  port: z.coerce.number().int().positive().default(DEFAULT_PORT),
  corsOrigin: z.string().default(DEFAULT_CORS_ORIGIN),
});

const env = envSchema.parse({
  nodeEnv: process.env.NODE_ENV,
  port: process.env.PORT,
  corsOrigin: process.env.CORS_ORIGIN,
});

module.exports = env;


