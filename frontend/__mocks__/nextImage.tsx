import React from 'react';

const NextImage = (props: {
  src: string;
  alt?: string;
  className?: string;
  width?: number;
  height?: number;
  [key: string]: unknown;
}) => {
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

export default NextImage;
