import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  ts.sys.readFile,
);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const moduleNameMapper = {
  ...pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  // Mapear importaciones .js de Prisma (que genera importaciones explícitas a
  // ./internal/class.js, etc.) a los archivos .ts reales generados por prisma.
  '^\\./internal/class\\.js$': '<rootDir>/src/generated/prisma/internal/class.ts',
  '^\\./internal/prismaNamespace\\.js$':
    '<rootDir>/src/generated/prisma/internal/prismaNamespace.ts',
  '^\\./enums\\.js$': '<rootDir>/src/generated/prisma/enums.ts',
};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper,
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    'libs/**/*.(t|j)s',
    'apps/**/*.(t|j)s',
  ],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
};

export default config;
