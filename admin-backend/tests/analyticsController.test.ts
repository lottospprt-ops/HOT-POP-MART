import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { analyticsController } from '../src/controllers/analyticsController';

describe('Analytics Controller', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let responseObject = {};

  beforeEach(() => {
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockImplementation((result) => {
        responseObject = result;
      }),
    };
  });

  it('should return analytics data', async () => {
    await analyticsController.getAnalytics(
      mockRequest as Request,
      mockResponse as Response
    );

    expect(mockResponse.status).toHaveBeenCalledWith(200);
    expect(responseObject).toHaveProperty('data');
  });

  it('should handle errors', async () => {
    // Simulate error condition
    mockRequest = {
      // Add invalid data to trigger error
    };

    await analyticsController.getAnalytics(
      mockRequest as Request,
      mockResponse as Response
    );

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(responseObject).toHaveProperty('error');
  });
});
