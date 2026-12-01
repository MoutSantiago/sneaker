import React from 'react';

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

export default NextLink;