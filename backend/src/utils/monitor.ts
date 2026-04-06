import os from 'os';
import { logger } from './logger.js';

interface Metrics {
  uptime: number;
  memory: {
    total: number;
    used: number;
    free: number;
    percentUsed: number;
  };
  cpu: {
    user: number;
    system: number;
  };
  requests: {
    total: number;
    successful: number;
    errors: number;
    errorRate: number;
  };
  avgResponseTime: number;
}

interface Alert {
  level: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  timestamp: string;
  metric: string;
}

class Monitor {
  private startTime: number = Date.now();
  private requestCount: number = 0;
  private errorCount: number = 0;
  private totalResponseTime: number = 0;
  private alerts: Alert[] = [];
  private thresholds = {
    memoryUsagePercent: 85,
    errorRatePercent: 5,
    avgResponseTimeMs: 1000
  };

  // System memory info
  getMemoryUsage(): Metrics['memory'] {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    return {
      total: totalMem,
      used: usedMem,
      free: freeMem,
      percentUsed: (usedMem / totalMem) * 100
    };
  }

  // System CPU info
  getCpuUsage() {
    const cpus = os.cpus();
    let totalUser = 0, totalSystem = 0;
    
    cpus.forEach(cpu => {
      totalUser += cpu.times.user;
      totalSystem += cpu.times.system;
    });

    return {
      user: Math.round(totalUser / cpus.length),
      system: Math.round(totalSystem / cpus.length)
    };
  }

  // Record HTTP request
  recordRequest(success: boolean, responseTime: number): void {
    this.requestCount++;
    if (!success) this.errorCount++;
    this.totalResponseTime += responseTime;

    // Check thresholds
    this.checkThresholds();
  }

  // Check if any thresholds are exceeded
  private checkThresholds(): void {
    const memory = this.getMemoryUsage();
    const errorRate = (this.errorCount / this.requestCount) * 100;
    const avgResponseTime = this.totalResponseTime / this.requestCount;

    // Memory threshold
    if (memory.percentUsed > this.thresholds.memoryUsagePercent) {
      this.addAlert('CRITICAL', `High memory usage: ${memory.percentUsed.toFixed(2)}%`, 'memory');
    }

    // Error rate threshold
    if (errorRate > this.thresholds.errorRatePercent && this.requestCount > 100) {
      this.addAlert('WARNING', `High error rate: ${errorRate.toFixed(2)}%`, 'error_rate');
    }

    // Response time threshold
    if (avgResponseTime > this.thresholds.avgResponseTimeMs) {
      this.addAlert('WARNING', `High average response time: ${avgResponseTime.toFixed(0)}ms`, 'response_time');
    }
  }

  // Add alert
  private addAlert(level: Alert['level'], message: string, metric: string): void {
    const alert: Alert = {
      level,
      message,
      timestamp: new Date().toISOString(),
      metric
    };
    this.alerts.push(alert);

    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts.shift();
    }

    // Log critical alerts
    if (level === 'CRITICAL') {
      logger.logCritical(`Alert: ${message}`, new Error(message));
    } else {
      logger.warn(message, 'MONITOR');
    }
  }

  // Get comprehensive metrics
  getMetrics(): Metrics {
    const memory = this.getMemoryUsage();
    const errorRate = this.requestCount > 0 ? (this.errorCount / this.requestCount) * 100 : 0;
    const avgResponseTime = this.requestCount > 0 ? this.totalResponseTime / this.requestCount : 0;

    return {
      uptime: Date.now() - this.startTime,
      memory,
      cpu: this.getCpuUsage(),
      requests: {
        total: this.requestCount,
        successful: this.requestCount - this.errorCount,
        errors: this.errorCount,
        errorRate: errorRate
      },
      avgResponseTime: Math.round(avgResponseTime)
    };
  }

  // Get recent alerts
  getAlerts(limit: number = 10): Alert[] {
    return this.alerts.slice(-limit);
  }

  // Get health status
  getHealthStatus(): { status: 'healthy' | 'degraded' | 'unhealthy'; issues: string[] } {
    const metrics = this.getMetrics();
    const issues: string[] = [];

    if (metrics.memory.percentUsed > this.thresholds.memoryUsagePercent) {
      issues.push(`High memory usage: ${metrics.memory.percentUsed.toFixed(2)}%`);
    }

    if (metrics.requests.errorRate > this.thresholds.errorRatePercent && this.requestCount > 100) {
      issues.push(`High error rate: ${metrics.requests.errorRate.toFixed(2)}%`);
    }

    if (metrics.avgResponseTime > this.thresholds.avgResponseTimeMs) {
      issues.push(`High response time: ${metrics.avgResponseTime}ms`);
    }

    const status = issues.length === 0 ? 'healthy' : issues.length === 1 ? 'degraded' : 'unhealthy';
    return { status, issues };
  }

  // Reset metrics (optional)
  reset(): void {
    this.requestCount = 0;
    this.errorCount = 0;
    this.totalResponseTime = 0;
    this.startTime = Date.now();
  }
}

export const monitor = new Monitor();
