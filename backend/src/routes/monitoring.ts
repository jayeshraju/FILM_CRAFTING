import { Router, Request, Response } from 'express';
import { monitor } from '../utils/monitor.js';
import { logger } from '../utils/logger.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

// GET /monitoring/metrics — detailed metrics
router.get('/metrics', (req: Request, res: Response) => {
  try {
    const metrics = monitor.getMetrics();
    res.json(sendSuccess(metrics, 'Metrics retrieved successfully'));
  } catch (error: any) {
    logger.error('Error retrieving metrics', error);
    res.status(500).json({ error: 'Failed to retrieve metrics' });
  }
});

// GET /monitoring/health — health status
router.get('/health', (req: Request, res: Response) => {
  try {
    const health = monitor.getHealthStatus();
    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 503 : 503;
    res.status(statusCode).json(sendSuccess(health, 'Health status retrieved'));
  } catch (error: any) {
    logger.error('Error retrieving health status', error);
    res.status(500).json({ error: 'Failed to retrieve health status' });
  }
});

// GET /monitoring/alerts — recent alerts
router.get('/alerts', (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const alerts = monitor.getAlerts(limit);
    res.json(sendSuccess(alerts, 'Alerts retrieved successfully'));
  } catch (error: any) {
    logger.error('Error retrieving alerts', error);
    res.status(500).json({ error: 'Failed to retrieve alerts' });
  }
});

// POST /monitoring/reset — reset metrics (admin only)
router.post('/reset', (req: Request, res: Response) => {
  try {
    monitor.reset();
    logger.info('Metrics reset by admin', 'MONITORING');
    res.json(sendSuccess({ message: 'Metrics reset successfully' }, 'Metrics reset'));
  } catch (error: any) {
    logger.error('Error resetting metrics', error);
    res.status(500).json({ error: 'Failed to reset metrics' });
  }
});

export default router;
