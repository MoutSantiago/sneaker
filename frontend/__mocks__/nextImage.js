const React = require('react');

const NextImage = (props) => {
  const { src, alt, className, width, height, fill, priority, ...rest } = props;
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

module.exports = { default: NextImage, __esModule: true };
