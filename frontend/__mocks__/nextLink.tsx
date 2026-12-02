import React from 'react';

const NextLink = (props: {
  href: string;
  className?: string;
  children: React.ReactNode;
  [key: string]: unknown;
}) => {
  const { children, href, className, ...rest } = props;
  return React.createElement(
    'a',
    {
      href,
      className,
      'data-testid': 'next-link',
      ...rest,
    },
    children,
  );
};

export default NextLink;
