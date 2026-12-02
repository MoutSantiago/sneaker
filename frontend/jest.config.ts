/**
 * For a detailed explanation regarding each configuration property, visit:
 * https://jestjs.io/docs/configuration
 */

import type {Config} from 'jest';

const config: Config = {
  // Transform TypeScript/TSX/JS files with babel-jest
  transform: {
    '^.+\\.(ts|tsx|js|jsx)$': ['babel-jest', {
      configFile: false,
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        '@babel/preset-react',
        '@babel/preset-typescript',
      ],
    }],
  },

  // Transform ignore patterns - permitir transformar módulos ESM de next/
  transformIgnorePatterns: [],

  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],

  // Test environment
  testEnvironment: 'jsdom',

  // Setup files after env
  setupFilesAfterEnv: [
    '@testing-library/jest-dom',
    '<rootDir>/jest.setup.js',
  ],

  // Module name mapper for path aliases and static assets
  moduleNameMapper: {
    '^@/public/(.*)$': '<rootDir>/__mocks__/fileMock.js',
    '.*/next/image\\.js$': '<rootDir>/__mocks__/nextImage.js',
    '.*/next/link\\.js$': '<rootDir>/__mocks__/nextLink.js',
    '^@/(.*)$': '<rootDir>/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|webp|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },

  // Test match patterns
  testMatch: [
    '**/*.test.(ts|tsx)',
  ],

  // Ignore patterns
  testPathIgnorePatterns: ['/node_modules/', '/.next/'],

  // Automatically clear mock calls, instances, contexts and results before every test
  clearMocks: true,

  // Collect coverage
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageProvider: 'v8',
};

export default config;
