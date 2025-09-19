import { Request, Response } from 'express';
import { AnalyticsService } from '../services/analyticsService';
import { logger } from '../utils/logger';
import { APIResponse } from '../../../shared/types';

export class AnalyticsController {
  private analyticsService: AnalyticsService;

  constructor() {
    this.analyticsService = new AnalyticsService();
  }

  private validateTimeRange(timeRange: string): string {
    const validRanges = ['24h', '7d', '30d', '90d', '1y'];
    return validRanges.includes(timeRange) ? timeRange : '30d';
  }

  private validateGroupBy(groupBy: string): 'day' | 'week' | 'month' {
    const validGroups = ['day', 'week', 'month'];
    return validGroups.includes(groupBy) ? groupBy as 'day' | 'week' | 'month' : 'day';
  }

  // Get user analytics
  getUserAnalytics = async (req: Request, res: Response) => {
    try {
      const timeRange = this.validateTimeRange(req.query.timeRange as string);
      const groupBy = this.validateGroupBy(req.query.groupBy as string);
      
      const analytics = await this.analyticsService.getUserAnalytics({
        timeRange,
        groupBy,
      });

      const response: APIResponse = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting user analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to retrieve user analytics',
        },
      });
    }
  };

  // Get product analytics
  getProductAnalytics = async (req: Request, res: Response) => {
    try {
      const { timeRange = '30d', category, groupBy = 'day' } = req.query;
      
      const analytics = await this.analyticsService.getProductAnalytics({
        timeRange: timeRange as string,
        category: category as string,
        groupBy: groupBy as 'day' | 'week' | 'month',
      });

      const response: APIResponse = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting product analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to retrieve product analytics',
        },
      });
    }
  };

  // Get revenue analytics
  getRevenueAnalytics = async (req: Request, res: Response) => {
    try {
      const { timeRange = '30d', groupBy = 'day' } = req.query;
      
      const analytics = await this.analyticsService.getRevenueAnalytics({
        timeRange: timeRange as string,
        groupBy: groupBy as 'day' | 'week' | 'month',
      });

      const response: APIResponse = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting revenue analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to retrieve revenue analytics',
        },
      });
    }
  };

  // Get real-time dashboard data
  getDashboardData = async (req: Request, res: Response) => {
    try {
      const dashboardData = await this.analyticsService.getDashboardData();

      const response: APIResponse = {
        success: true,
        data: dashboardData,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting dashboard data:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'DASHBOARD_ERROR',
          message: 'Failed to retrieve dashboard data',
        },
      });
    }
  };

  // Get geographic analytics
  getGeographicAnalytics = async (req: Request, res: Response) => {
    try {
      const { timeRange = '30d' } = req.query;
      
      const analytics = await this.analyticsService.getGeographicAnalytics({
        timeRange: timeRange as string,
      });

      const response: APIResponse = {
        success: true,
        data: analytics,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting geographic analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to retrieve geographic analytics',
        },
      });
    }
  };

  // Generate custom report
  generateCustomReport = async (req: Request, res: Response) => {
    try {
      const { reportConfig } = req.body;
      
      const report = await this.analyticsService.generateCustomReport(reportConfig);

      const response: APIResponse = {
        success: true,
        data: report,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error generating custom report:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'REPORT_ERROR',
          message: 'Failed to generate custom report',
        },
      });
    }
  };

  // Export analytics data
  exportAnalytics = async (req: Request, res: Response) => {
    try {
      const { type, format = 'csv', timeRange = '30d' } = req.query;
      
      const exportData = await this.analyticsService.exportAnalytics({
        type: type as string,
        format: format as 'csv' | 'json' | 'xlsx',
        timeRange: timeRange as string,
      });

      // Set appropriate headers for file download
      const safeType = (type as string || 'general').replace(/[^a-zA-Z0-9]/g, '_');
      const safeFormat = ['csv', 'json', 'xlsx'].includes(format as string) ? format : 'csv';
      const filename = `analytics_${safeType}_${new Date().toISOString().split('T')[0]}.${safeFormat}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      if (safeFormat === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
      } else if (safeFormat === 'json') {
        res.setHeader('Content-Type', 'application/json');
      } else if (safeFormat === 'xlsx') {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }

      res.send(exportData);
    } catch (error) {
      logger.error('Error exporting analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'EXPORT_ERROR',
          message: 'Failed to export analytics data',
        },
      });
    }
  };

  // Get performance metrics
  getPerformanceMetrics = async (req: Request, res: Response) => {
    try {
      const { timeRange = '24h' } = req.query;
      
      const metrics = await this.analyticsService.getPerformanceMetrics({
        timeRange: timeRange as string,
      });

      const response: APIResponse = {
        success: true,
        data: metrics,
        meta: {
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string,
          version: '1.0.0',
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting performance metrics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'METRICS_ERROR',
          message: 'Failed to retrieve performance metrics',
        },
      });
    }
  };
}