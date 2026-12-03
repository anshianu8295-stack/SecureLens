const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    status = 409;
    message = `This ${field} is already registered`;
  }
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID';
  }
  if (err.name === 'ValidationError') {
    status = 422;
    message = err.message;
  }
  if (err.name === 'MulterError') {
    status = 400;
    message = err.message;
  }

  if (status === 500) console.error(err);

  res.status(status).json({
    success: false,
    message: status === 500 ? 'Something went wrong on the server' : message,
    errors: err.errors,
  });
};

export default errorHandler;
