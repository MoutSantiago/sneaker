import '@testing-library/jest-dom';

// Mock next/image globally
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    const { src, alt, className, fill, priority, ...rest } = props;
    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Object.assign(document.createElement('img'), {
        src,
        alt,
        className,
        'data-testid': 'next-image',
        ...rest,
      })
    );
  },
}));

// Mock next/link globally
jest.mock('next/link', () => ({
  __esModule: true,
  default: (props: any) => {
    const { children, href, className, ...rest } = props;
    const a = document.createElement('a');
    a.href = href;
    a.className = className;
    a.setAttribute('data-testid', 'next-link');
    if (typeof children === 'string') {
      a.textContent = children;
    } else if (Array.isArray(children)) {
      children.forEach((child) => {
        if (typeof child === 'string') {
          a.textContent += child;
        }
      });
    }
    Object.assign(a, rest);
    return a;
  },
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
    };
  },
  usePathname() {
    return '/';
  },
  useSearchParams() {
    return new URLSearchParams();
  },
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));