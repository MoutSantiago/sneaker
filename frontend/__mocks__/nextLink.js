const React = require('react');

const NextLink = (props) => {
  const { children, href, className, ...rest } = props;
  return React.createElement('a', {
    href,
    className,
    'data-testid': 'next-link',
    children,
    ...rest,
  });
};

module.exports = { default: NextLink, __esModule: true };
