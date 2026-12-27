import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
import companyRoutes from './modules/companies/company.routes.js';
import importRoutes from './modules/imports/import.routes.js';
import offeringRoutes from './modules/offerings/offering.routes.js';
import { ApiResponse } from './utils/ApiResponse.js';

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/v1/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return ApiResponse.send(res, {
    message: 'Job Application Tracker API is running',
    data: {
      status: 'ok',
      environment: env.NODE_ENV,
      database: dbStates[mongoose.connection.readyState] || 'unknown',
      uptimeSeconds: Math.floor(process.uptime()),
    },
  });
});

app.use('/api/v1/companies', companyRoutes);
app.use('/api/v1/imports', importRoutes);
app.use('/api/v1/offerings', offeringRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
