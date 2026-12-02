const React = require('react');

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn().mockResolvedValue(undefined),
      back: jest.fn(),
      locale: undefined,
    };
  },
  usePathname() {
    return '/';
  },
  useSearchParams() {
    return new URLSearchParams();
  },
}));

// Mock next/image
jest.mock('next/image', () => {
  const NextImage = (props) => {
    const { src, alt, className, width, height, ...rest } = props;
    return React.createElement('img', {
      src,
      alt,
      className,
      width,
      height,
      'data-testid': 'next-image',
      ...rest,
    });
  };
  return { __esModule: true, default: NextImage };
});
