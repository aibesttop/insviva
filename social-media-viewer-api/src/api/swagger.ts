/**
 * Swagger API文档配置
 */

import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Social Media Viewer API',
      version: '1.0.0',
      description: 'Universal Social Media Content Viewer API with plugin architecture',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.socialmediaviewer.com',
        description: 'Production server'
      }
    ],
    tags: [
      {
        name: 'Instagram',
        description: 'Instagram content viewer endpoints'
      },
      {
        name: 'TikTok',
        description: 'TikTok content viewer endpoints'
      },
      {
        name: 'YouTube',
        description: 'YouTube content viewer endpoints'
      }
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      },
      schemas: {
        UserProfile: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            fullName: { type: 'string' },
            bio: { type: 'string' },
            profilePicUrl: { type: 'string' },
            isVerified: { type: 'boolean' },
            isPrivate: { type: 'boolean' },
            followerCount: { type: 'integer' },
            followingCount: { type: 'integer' },
            postCount: { type: 'integer' }
          }
        },
        Story: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            username: { type: 'string' },
            media: {
              type: 'array',
              items: { $ref: '#/components/schemas/MediaFile' }
            },
            timestamp: { type: 'string', format: 'date-time' },
            expiresAt: { type: 'string', format: 'date-time' }
          }
        },
        MediaFile: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            type: { type: 'string', enum: ['image', 'video', 'carousel'] },
            url: { type: 'string' },
            thumbnailUrl: { type: 'string' },
            width: { type: 'integer' },
            height: { type: 'integer' },
            duration: { type: 'number' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'object' }
              }
            },
            timestamp: { type: 'string', format: 'date-time' }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'API key is missing or invalid',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        RateLimitError: {
          description: 'Too many requests',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        }
      }
    },
    security: [
      {
        ApiKeyAuth: []
      }
    ]
  },
  apis: ['./src/api/routes/*.ts']
};

export const swaggerSpec = swaggerJsdoc(options);
