import { Request, Response, NextFunction } from 'express';
import { monitor } from '../utils/monitor.js';

export const monitoringMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();

  // Intercept response end
  const originalSend = res.send;
  res.send = function(data) {
    const responseTime = Date.now() - startTime;
    const success = res.statusCode >= 200 && res.statusCode < 400;
    
    monitor.recordRequest(success, responseTime);
    
    // Call original send
    return originalSend.call(this, data);
  };

  next();
};

export default monitoringMiddleware;
