import type { Request, Response } from 'express';

// ─────────────────────────────────────────────────────────────
// Health Check Controller
// Returns system status for load-balancer and readiness probes.
// ─────────────────────────────────────────────────────────────

interface HealthResponse {
  success: true;
  status: 'healthy';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
}

export const healthCheck = (_req: Request, res: Response): void => {
  const response: HealthResponse = {
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env['NODE_ENV'] ?? 'development',
    version: process.env['npm_package_version'] ?? '1.0.0',
  };

  res.status(200).json(response);
};
